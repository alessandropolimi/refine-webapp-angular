import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {

  username = "";
  password = "";
  course = "";
  age: number | null = null;
  gender = "o";
  showPassword = false;

  goLogin() {
  this.router.navigate(['/login']);
}

  constructor(private http: HttpClient, private router: Router) {}

  register() {
  if (!this.username || !this.password || !this.course) {
    alert("Please fill all required fields");
    return;
  }

  


  const body = {
    username: this.username,
    password: this.password,
    course: this.course,
    age: this.age,
    gender: this.gender
  };

  this.http.post('http://localhost:3001/api/user/register', body).subscribe({
    next: () => {
      // LOGIN AUTOMÁTICO 🔥🔥🔥

      localStorage.setItem('loggedUser', this.username);

      // Redirigir al dashboard
      this.router.navigate(['/dashboard']);
    },
    error: (err) => {
      console.error("Register error:", err);
      alert("Error creating account");
    }
  });
}


  backToLogin() {
    this.router.navigate(['/login']);
  }
}
