import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, ParamMap } from '@angular/router';
import { SurveyService } from '../../services/survey.service';
import { HttpClient } from '@angular/common/http';

/**
 * Icon type used for rating icons.
 */
type Icon = { src: string; label: string };

/**
 * Task definition.
 * Each task contains video, question and AI answer.
 */
type Task = {
  title: string;
  description: string;
  videoSrc: string;
  question: string;
  aiAnswer: string;
};

/** ========= GRAPH TYPES (Page 2) ========= */

/**
 * Raw edge coming from graph.json.
 */
type RawGraphEdge = { 
  source: string; 
  target: string; 
  label: string;
  id?: string;
};

/**
 * Raw graph item from dataset.
 * Each item can contain multiple frames.
 */
type RawGraphItem = {
  question?: string;
  answer?: string;
  start?: number;
  end?: number;
  graph?: string;
  edges: RawGraphEdge[][]; // Array of frames, each frame is an array of edges
};

/**
 * Graph types used in the UI.
 */
type FrameNode = { id: string; label: string; x: number; y: number };
type FrameEdge = { source: string; target: string; label: string };
type FrameGraph = { title: string; nodes: FrameNode[]; edges: FrameEdge[] };

/**
 * SurveyComponent
 * ---------------
 * Main component that controls the whole survey flow.
 * It manages tasks, pages, navigation, data persistence
 * and graph visualization.
 */
@Component({
  selector: 'app-survey',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './survey.component.html',
  styleUrls: ['./survey.component.css']
})
export class SurveyComponent implements OnInit {

  // ===== CONFIGURATION =====
  TOTAL_TASKS = 15;
  private VIDEO_COUNT = 7;
  surveyId!: number;

  // ===== UI STATE =====
  taskNumber = 1;
  pageNumber = 1;
  isLast = false;
  pageKey = 0;

  /** Forces Angular to re-render page content */
  private bumpPageKey() { this.pageKey++; }

  // ===== FORM VALUES =====
  relyBefore: number | null = null;
  trustBefore: number | null = null;
  answerRating: number | null = null;
  graphRating: number | null = null;
  trustAfter: number | null = null;
  explanation = '';

  // ===== DATA =====
  currentTask!: Task;

  /** Reference to the video element */
  @ViewChild('videoEl') videoEl?: ElementRef<HTMLVideoElement>;

  /** Rating icons used across the survey */
  icons: Icon[] = [
    { src: 'assets/icons/vote_0.svg', label: 'Very Low' },
    { src: 'assets/icons/vote_1.svg', label: 'Low' },
    { src: 'assets/icons/vote_2.svg', label: 'Neutral' },
    { src: 'assets/icons/vote_3.svg', label: 'High' },
    { src: 'assets/icons/vote_4.svg', label: 'Very High' }
  ];

  /**
   * Static task generation.
   * Videos are reused cyclically.
   */
  private tasks: Task[] = Array.from({ length: 15 }).map((_, idx) => {
    const n = idx + 1;
    const vid = ((n - 1) % this.VIDEO_COUNT) + 1;
    return {
      title: `Task ${n}`,
      description: `Watch the video and answer the questions for task ${n}.`,
      videoSrc: `assets/videos/video${vid}.mp4`,
      question: `Question for task ${n}`,
      aiAnswer: `AI answer for task ${n}`
    };
  });

  /** Stores saved steps retrieved from backend */
  private stepsMap: Record<number, any> = {};

  /** ========= Page 2 (Ask Model) state ========= */
  qaQuestion = '';
  qaAnswer = '';
  frameGraphs: FrameGraph[] = [];

  private graphDataset: RawGraphItem[] = [];
  private graphLoaded = false;

  /** Node dragging state */
  private dragging: { gIndex: number; nodeId: string } | null = null;

  constructor(
    private surveyService: SurveyService,
    private router: Router,
    private route: ActivatedRoute,
    private http: HttpClient
  ) { }

  /**
   * ngOnInit
   * --------
   * - Checks authentication
   * - Reads survey mode
   * - Loads survey ID from route
   * - Loads existing answers and graphs
   */
  ngOnInit(): void {
    const username = localStorage.getItem('loggedUser');
    const mode = localStorage.getItem('surveyMode');

    if (!username) {
      this.router.navigate(['/login']);
      return;
    }

    if (!mode) {
      localStorage.setItem('surveyMode', 'resume');
    }

    this.route.paramMap.subscribe((params: ParamMap) => {
      const idStr = params.get('id');
      const id = Number(idStr);

      if (!idStr || Number.isNaN(id) || id <= 0) {
        this.router.navigate(['/dashboard']);
        return;
      }

      this.surveyId = id;
      this.loadGraphDataset().then(() => this.loadExistingSteps());
    });
  }

  /** =========================
   *  PAGE 2: load graph.json
   *  ========================= */
  private async loadGraphDataset(): Promise<void> {
    if (this.graphLoaded) return;

    try {
      const data = await this.http
        .get<RawGraphItem[]>('assets/data/graph.json')
        .toPromise();

      this.graphDataset = Array.isArray(data) ? data : [];
      console.log('✅ Loaded', this.graphDataset.length, 'graph items');
    } catch (e) {
      console.error('❌ Error loading assets/data/graph.json', e);
      this.graphDataset = [];
    } finally {
      this.graphLoaded = true;
    }
  }

  /** ==================================
   *  PAGE 2: build random graphs
   *  ================================== */
  private async buildPage2GraphsForTask(taskNumber: number): Promise<void> {
    await this.loadGraphDataset();

    this.qaQuestion = this.currentTask.question;
    this.qaAnswer = this.currentTask.aiAnswer;

    if (!this.graphDataset.length) {
      console.warn('⚠️ No graph data available');
      this.frameGraphs = [];
      return;
    }

    // Select a random graph item
    const randomItem =
      this.graphDataset[Math.floor(Math.random() * this.graphDataset.length)];

    // Override question and answer if provided by dataset
    if (randomItem.question) this.qaQuestion = randomItem.question;
    if (randomItem.answer) this.qaAnswer = randomItem.answer;

    // Extract up to 4 frames
    const frames = randomItem.edges ?? [];
    const numFrames = Math.min(4, frames.length);

    this.frameGraphs = [];
    for (let i = 0; i < numFrames; i++) {
      const frameEdges = frames[i];
      if (!frameEdges || frameEdges.length === 0) continue;

      const graph = this.framesToGraph(frameEdges, i + 1);
      this.frameGraphs.push(graph);
    }

    console.log('✅ Built', this.frameGraphs.length, 'graphs for task', taskNumber);
  }

  /**
   * Converts a frame (array of edges) into a FrameGraph.
   */
  private framesToGraph(edges: RawGraphEdge[], index: number): FrameGraph {
    const W = 520, H = 320;

    // 1. Extract unique nodes
    const nodeSet = new Set<string>();
    edges.forEach(e => {
      nodeSet.add(e.source);
      nodeSet.add(e.target);
    });

    const nodeIds = Array.from(nodeSet);

    // 2. Circular layout
    const r = Math.min(W, H) * 0.35;
    const nodes: FrameNode[] = nodeIds.map((id, idx) => {
      const angle = (2 * Math.PI * idx) / Math.max(1, nodeIds.length);
      return {
        id,
        label: this.formatNodeLabel(id),
        x: W / 2 + r * Math.cos(angle),
        y: H / 2 + r * Math.sin(angle)
      };
    });

    // 3. Copy edges
    const frameEdges: FrameEdge[] = edges.map(e => ({
      source: e.source,
      target: e.target,
      label: this.formatEdgeLabel(e.label)
    }));

    return {
      title: `Graph ${index}`,
      nodes,
      edges: frameEdges
    };
  }

  /** Formats node labels for readability */
  private formatNodeLabel(id: string): string {
    return id
      .replace(/_/g, ' ')
      .split(' ')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ')
      .substring(0, 15);
  }

  /** Formats edge labels */
  private formatEdgeLabel(label: string): string {
    return label.replace(/_/g, ' ').substring(0, 20);
  }

  /** SVG helper methods */
  nodeX(g: FrameGraph, id: string): number {
    return g.nodes.find(n => n.id === id)?.x ?? 0;
  }
  nodeY(g: FrameGraph, id: string): number {
    return g.nodes.find(n => n.id === id)?.y ?? 0;
  }
  edgeMidX(g: FrameGraph, e: FrameEdge): number {
    return (this.nodeX(g, e.source) + this.nodeX(g, e.target)) / 2;
  }
  edgeMidY(g: FrameGraph, e: FrameEdge): number {
    return (this.nodeY(g, e.source) + this.nodeY(g, e.target)) / 2;
  }

  /** =========================
   *  Drag & Drop for nodes
   *  ========================= */
  onNodePointerDown(ev: PointerEvent, gIndex: number, nodeId: string) {
    ev.preventDefault();
    (ev.target as Element).setPointerCapture?.(ev.pointerId);
    this.dragging = { gIndex, nodeId };
  }

  onSvgPointerMove(ev: PointerEvent, gIndex: number) {
    if (!this.dragging || this.dragging.gIndex !== gIndex) return;

    const svg = ev.currentTarget as SVGSVGElement;
    const pt = svg.createSVGPoint();
    pt.x = ev.clientX;
    pt.y = ev.clientY;

    const ctm = svg.getScreenCTM();
    if (!ctm) return;

    const loc = pt.matrixTransform(ctm.inverse());

    const g = this.frameGraphs[gIndex];
    const n = g.nodes.find(x => x.id === this.dragging!.nodeId);
    if (!n) return;

    n.x = Math.max(18, Math.min(520 - 18, loc.x));
    n.y = Math.max(18, Math.min(320 - 18, loc.y));
  }

  onSvgPointerUp() {
    this.dragging = null;
  }

  // =========================
  // Rating click handlers
  // =========================
  selectRelyBefore(i: number) { this.relyBefore = i; }
  selectTrustBefore(i: number) {
    this.trustBefore = i;
    if (i !== 0 && this.pageNumber === 1) this.explanation = '';
  }
  selectAnswerRating(i: number) { this.answerRating = i; }
  selectGraphRating(i: number) { this.graphRating = i; }
  selectTrustAfter(i: number) { this.trustAfter = i; }

  // =========================
  // Navigation
  // =========================
  back() {
    if (this.pageNumber > 1) {
      this.pageNumber--;
      this.refreshIsLast();
      this.resetAll();
      this.bumpPageKey();
      this.loadCurrentPageState();
      return;
    }

    if (this.taskNumber > 1) {
      this.taskNumber--;
      this.pageNumber = 3;
      this.loadTask(this.taskNumber);
      this.refreshIsLast();
      this.resetAll();
      this.bumpPageKey();
      this.loadCurrentPageState();
      return;
    }

    this.router.navigate(['/dashboard']);
  }

  private resetAll() {
    this.relyBefore = null;
    this.trustBefore = null;
    this.answerRating = null;
    this.graphRating = null;
    this.trustAfter = null;
    this.explanation = '';
  }

  exit() {
    if (this.canContinueSoft()) this.saveCurrentPage();
    this.router.navigate(['/dashboard']);
  }

  next() {
    if (!this.canContinue()) return;

    this.saveCurrentPage();

    if (this.pageNumber < 3) {
      this.pageNumber++;
      this.refreshIsLast();
      this.resetAll();
      this.bumpPageKey();
      this.loadCurrentPageState();
      return;
    }

    if (this.taskNumber < this.TOTAL_TASKS) {
      this.taskNumber++;
      this.pageNumber = 1;
      this.loadTask(this.taskNumber);
      this.refreshIsLast();
      this.resetAll();
      this.bumpPageKey();
      this.loadCurrentPageState();
      return;
    }

    this.finishSurvey();
  }

  // =========================
  // Core logic
  // =========================
  private loadTask(task: number) {
    this.currentTask = this.tasks[task - 1] ?? this.tasks[0];
    this.reloadVideo();
    this.buildPage2GraphsForTask(task);
  }

  finishSurvey() {
    this.saveCurrentPage();
    const surveyId = this.surveyId;

    this.surveyService.markSurveyCompleted(surveyId).subscribe({
      next: () => {
        localStorage.removeItem('surveyMode');
        this.router.navigate(['/final']);
      },
      error: (err: any) => {
        console.error('❌ markSurveyCompleted error:', err);
        localStorage.removeItem('surveyMode');
        this.router.navigate(['/final']);
      }
    });
  }

  private reloadVideo() {
    setTimeout(() => {
      try { this.videoEl?.nativeElement?.load(); } catch { }
    });
  }

  private refreshIsLast() {
    this.isLast =
      (this.taskNumber === this.TOTAL_TASKS && this.pageNumber === 3);
  }

  /**
   * Loads saved steps from backend and restores progress.
   */
  private loadExistingSteps() {
    this.surveyService.getSteps(this.surveyId).subscribe({
      next: (rows: any[]) => {
        this.stepsMap = {};
        for (const r of (rows ?? [])) {
          this.stepsMap[Number(r.step)] = r;
        }

        const mode = localStorage.getItem('surveyMode');

        if (mode === 'view') {
          this.taskNumber = 1;
          this.pageNumber = 1;
        } else {
          const { t, p } = this.findResumePoint();
          this.taskNumber = t;
          this.pageNumber = p;
        }

        this.loadTask(this.taskNumber);
        this.refreshIsLast();
        this.loadCurrentPageState();
      },
      error: () => this.router.navigate(['/dashboard'])
    });
  }

  /**
   * Finds where the user should resume the survey.
   */
  private findResumePoint(): { t: number; p: number } {
    for (let t = 1; t <= this.TOTAL_TASKS; t++) {
      const row = this.stepsMap[t];
      if (!row) return { t, p: 1 };

      const hasPage1 =
        row.answer_trustmeter_before !== null &&
        row.answer_trustmeter_before !== undefined;

      if (!hasPage1) return { t, p: 1 };

      const hasPage3 =
        row.answer_rely_answer !== null && row.answer_rely_answer !== undefined &&
        row.answer_rely_graph !== null && row.answer_rely_graph !== undefined;

      if (!hasPage3) return { t, p: 2 };
    }

    return { t: this.TOTAL_TASKS, p: 3 };
  }

  /**
   * Restores form values for the current page.
   */
  private loadCurrentPageState() {
    this.resetAll();

    const row = this.stepsMap[this.taskNumber];
    if (!row) return;

    if (this.pageNumber === 1) {
      this.relyBefore = row.answer_rely_before ?? null;
      this.trustBefore = row.answer_trustmeter_before ?? null;
      this.explanation =
        row.answer_trustmeter_before_comment ?? '';
      return;
    }

    if (this.pageNumber === 3) {
      this.answerRating = row.answer_rely_answer ?? null;
      this.graphRating = row.answer_rely_graph ?? null;
      this.trustAfter = row.answer_trustmeter_after ?? null;
      this.explanation = row.answer_comment ?? '';
      return;
    }
  }

  /**
   * Hard validation: user cannot continue if required fields are missing.
   */
  private canContinue(): boolean {
    if (localStorage.getItem('surveyMode') === 'view') return true;

    if (this.pageNumber === 1) {
      if (this.trustBefore === null) return false;
      if (
        this.trustBefore === 0 &&
        (!this.explanation || this.explanation.trim().length < 2)
      ) return false;
      return true;
    }

    if (this.pageNumber === 2) return true;

    if (this.pageNumber === 3) {
      if (this.answerRating === null) return false;
      if (this.graphRating === null) return false;
      return true;
    }

    return true;
  }

  /**
   * Soft validation: used when exiting the survey.
   */
  private canContinueSoft(): boolean {
    if (localStorage.getItem('surveyMode') === 'view') return false;

    if (this.pageNumber === 1) {
      return (
        this.relyBefore !== null ||
        this.trustBefore !== null ||
        (this.explanation?.trim().length > 0)
      );
    }

    if (this.pageNumber === 3) {
      return (
        this.answerRating !== null ||
        this.graphRating !== null ||
        this.trustAfter !== null ||
        (this.explanation?.trim().length > 0)
      );
    }

    return true;
  }

  /**
   * Saves the current page state to backend.
   */
  private saveCurrentPage() {
    if (localStorage.getItem('surveyMode') === 'view') return;

    const username = localStorage.getItem('loggedUser');
    if (!username) return;

    const surveyId = this.surveyId;

    // Page 2 does not store answers
    if (this.pageNumber === 2) return;

    const step = this.taskNumber;
    const page = this.pageNumber;

    const payload: any = {
      survey_id: surveyId,
      username,
      step,
      video_id: `video${step}`
    };

    if (page === 1) {
      payload.answer_rely_before = this.relyBefore;
      payload.answer_trustmeter_before = this.trustBefore;
      payload.answer_trustmeter_before_comment =
        (this.trustBefore === 0) ? (this.explanation || '') : null;
    }

    if (page === 3) {
      payload.answer_rely_answer = this.answerRating;
      payload.answer_rely_graph = this.graphRating;
      payload.answer_comment = this.explanation || '';
      payload.answer_trustmeter_after = this.trustAfter;
    }

    this.surveyService.saveStep(payload).subscribe({
      next: () => {
        const prev = this.stepsMap[step] ?? {};
        this.stepsMap[step] = { ...prev, ...payload, step };
      },
      error: (err: any) => console.error('❌ saveStep error:', err)
    });
  }
}
