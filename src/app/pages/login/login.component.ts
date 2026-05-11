import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';

/**
 * LoginComponent
 * --------------
 * This component handles user authentication.
 * It allows the user to log in using a username and password.
 */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {

  /** Username entered by the user */
  username = "";

  /** Password entered by the user */
  password = "";

  /** Controls password visibility in the UI */
  showPassword = false;

  /**
   * Navigates to the sign-up (register) page.
   */
  goSignup() {
    this.router.navigate(['/register']);
  }

  /**
   * Constructor
   * @param router Angular router used for navigation
   * @param http HttpClient used to communicate with the backend API
   */
  constructor(private router: Router, private http: HttpClient) {}

  /**
   * Sends login credentials to the backend.
   * If authentication is successful, the user is stored in localStorage
   * and redirected to the dashboard.
   */
  login() {
    // Basic form validation
    if (!this.username || !this.password) {
      alert("Please fill in both fields");
      return;
    }

    this.http.post("http://localhost:3001/api/user/login", {
      username: this.username,
      password: this.password
    }).subscribe({
      next: (resp: any) => {
        // Store logged user in localStorage
        localStorage.setItem("loggedUser", resp.user.username);

        // Redirect to dashboard after successful login
        this.router.navigate(['/dashboard']);
      },
      error: () => {
        // Show error message if login fails
        alert("Incorrect username or password");
      }
    });
  }

  /**
   * Navigates to the registration page.
   */
  goToRegister() {
    this.router.navigate(['/register']);
  }
}
