import express from 'express';
import mysql from 'mysql2';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());


// ===============================
// 🔌 MYSQL CONNECTION
// ===============================
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'encuestas_ai'
});

db.connect(err => {
  if (err) {
    console.error("❌ Error connecting to MySQL:", err);
    return;
  }
  console.log("✅ Connected to MySQL");
});


// ===============================
// 👤 REGISTER USER
// ===============================
app.post('/api/user/register', (req, res) => {
  const { username, course, age, gender, password } = req.body;

  if (!username || !course || !password) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const query = `
    INSERT INTO user (username, course, age, gender, password)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.query(query, [username, course, age ?? 0, gender ?? 'o', password], err => {
    if (err) {
      console.error("❌ Error creating user:", err);
      return res.status(500).json({ error: err.message });
    }

    res.json({ success: true, username });
  });
});


// ===============================
// 🔐 LOGIN USER
// ===============================
app.post('/api/user/login', (req, res) => {
  const { username, password } = req.body;

  const query = `
    SELECT username, course, age, gender
    FROM user
    WHERE username = ? AND password = ?
  `;

  db.query(query, [username, password], (err, rows) => {
    if (err) {
      console.error("❌ Login error:", err);
      return res.status(500).json({ error: err.message });
    }

    if (rows.length === 0) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    res.json({ success: true, user: rows[0] });
  });
});


// ===============================
// 🆕 CREATE SURVEY
// ===============================
app.post('/api/survey', (req, res) => {
  const { username } = req.body;

  if (!username) {
    return res.status(400).json({ error: "Missing username" });
  }

  const query = `
    INSERT INTO survey (user_username, date)
    VALUES (?, CURDATE())
  `;

  db.query(query, [username], (err, result) => {
    if (err) {
      console.error("❌ Error inserting survey:", err);
      return res.status(500).json({ error: err.message });
    }

    res.json({
      id: result.insertId,
      username,
      date: new Date().toISOString().slice(0, 10)
    });
  });
});


// ===============================
// 💾 SAVE OR UPDATE A STEP
// ===============================
app.post('/api/survey-step', (req, res) => {
  const {
    survey_id,
    username,
    step,
    video_id,

    // page 1
    answer_rely_before,

    answer_trustmeter_before,
    answer_trustmeter_before_comment,

    // page 3
    answer_rely_answer,
    answer_rely_graph,
    answer_comment,
    answer_trustmeter_after
  } = req.body;

  if (!survey_id || !username || !step || !video_id) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const query = `
    INSERT INTO survey_step (
  user_username, survey_id, step, video_id,
  answer_rely_before,
  answer_trustmeter_before, answer_trustmeter_before_comment,
  answer_rely_answer, answer_rely_graph,
  answer_comment,
  answer_trustmeter_after
)

    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      video_id = VALUES(video_id),
    answer_rely_before =
  COALESCE(VALUES(answer_rely_before), answer_rely_before),

      answer_trustmeter_before =
        COALESCE(VALUES(answer_trustmeter_before), answer_trustmeter_before),
      answer_trustmeter_before_comment =
        COALESCE(VALUES(answer_trustmeter_before_comment), answer_trustmeter_before_comment),

      answer_rely_answer =
        COALESCE(VALUES(answer_rely_answer), answer_rely_answer),
      answer_rely_graph =
        COALESCE(VALUES(answer_rely_graph), answer_rely_graph),
      answer_comment =
        COALESCE(VALUES(answer_comment), answer_comment),
      answer_trustmeter_after =
        COALESCE(VALUES(answer_trustmeter_after), answer_trustmeter_after)
  `;

  db.query(
    query,
    [
      username,
      survey_id,
      step,
      video_id,
      answer_rely_before ?? null,
      answer_trustmeter_before ?? null,
      answer_trustmeter_before_comment ?? null,
      answer_rely_answer ?? null,
      answer_rely_graph ?? null,
      answer_comment ?? null,
      answer_trustmeter_after ?? null
    ],
    (err) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: err.message });
      }
      res.json({ success: true });
    }
  );
});



app.get('/api/survey-steps/:surveyId', (req, res) => {
  const { surveyId } = req.params;

  db.query(
    `SELECT * FROM survey_step WHERE survey_id = ? ORDER BY step ASC`,
    [surveyId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});


app.put('/api/survey/:id/complete', (req, res) => {
  const { id } = req.params;
  console.log('✅ COMPLETE CALLED for survey id =', id);

  db.query(
    'UPDATE survey SET completed = 1 WHERE id = ?',
    [id],
    (err, result) => {
      if (err) {
        console.error('❌ COMPLETE ERROR:', err);
        return res.status(500).json({ error: err.message });
      }
      console.log('✅ COMPLETE UPDATED rows=', result.affectedRows);
      res.json({ success: true });
    }
  );
});









// ===============================
// 📄 GET SURVEY BY ID (WITH EXPLANATION)
// ===============================
app.get('/api/survey/id/:id', (req, res) => {
  const { id } = req.params;

  const query = `
  SELECT 
    s.id,
    s.user_username AS username,
    s.date,
    st.step,
    st.video_id,
    st.answer_rely_answer AS answerRating,
    st.answer_rely_graph AS graphRating,
    st.answer_comment AS explanation

  FROM survey s
  LEFT JOIN survey_step st ON s.id = st.survey_id
  WHERE s.id = ?
  ORDER BY st.step ASC
`;



  db.query(query, [id], (err, rows) => {
    if (err) {
      console.error("❌ Error fetching survey:", err);
      return res.status(500).json({ error: err.message });
    }

    if (rows.length === 0) {
      return res.status(404).json({ error: "Survey not found" });
    }

    const base = {
      id: rows[0].id,
      username: rows[0].username,
      date: rows[0].date,
      data: Array(7).fill(null)
    };

    rows.forEach(r => {
      if (r.step !== null) {
        base.data[r.step - 1] = {
          step: r.step,
          video_id: r.video_id,
          answerRating: r.answerRating,
          graphRating: r.graphRating,
          explanation: r.explanation ?? ""
        };
      }
    });

    res.json(base);
  });
});

// ===============================
// 📄 OBTENER TODOS LOS SURVEYS DE UN USUARIO
// ===============================
app.get('/api/survey/:username', (req, res) => {
  const { username } = req.params;

  const query = `
    SELECT 
      s.id,
      s.user_username AS username,
      s.date,
      s.completed
    FROM survey s
    WHERE s.user_username = ?
    ORDER BY s.id DESC
  `;

  db.query(query, [username], (err, rows) => {
    if (err) {
      console.error("❌ Error obteniendo surveys:", err);
      return res.status(500).json({ error: err.message });
    }

    res.json(rows);
  });
});



// ===============================
// ▶️ RESUME SURVEY (next task/page)
// ===============================
app.get('/api/survey/:surveyId/resume', (req, res) => {
  const { surveyId } = req.params;

  const query = `
    SELECT task_number, page_number
    FROM survey_step
    WHERE survey_id = ? AND page_done = 0
    ORDER BY task_number ASC, page_number ASC
    LIMIT 1
  `;

  db.query(query, [surveyId], (err, rows) => {
    if (err) {
      console.error("❌ Error resuming survey:", err);
      return res.status(500).json({ error: err.message });
    }

    // Si no hay pendientes → survey completado
    if (!rows || rows.length === 0) {
      return res.json({ completed: true });
    }

    return res.json({
      completed: false,
      task_number: rows[0].task_number,
      page_number: rows[0].page_number
    });
  });
});


app.get('/api/debug/survey', (req, res) => {
  db.query('SELECT id, user_username, date FROM survey ORDER BY id DESC LIMIT 50', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// ===============================
// 🚀 START SERVER
// ===============================
const PORT = 3001;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
