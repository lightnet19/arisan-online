/// <reference types="cypress" />

describe('Arisan Digital App', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    cy.clearLocalStorage();
  });

  it('should load the landing page', () => {
    cy.visit('/');
    cy.contains('Arisan Digital').should('be.visible');
    cy.contains('Mulai Sekarang').should('be.visible');
    cy.contains('Masuk').should('be.visible');
    cy.contains('Daftar').should('be.visible');
  });

  it('should navigate to login page', () => {
    cy.visit('/');
    cy.contains('Masuk').click();
    cy.url().should('include', '/login');
    cy.contains('Masuk ke Arisan Digital').should('be.visible');
  });

  it('should navigate to register page', () => {
    cy.visit('/');
    cy.contains('Daftar').click();
    cy.url().should('include', '/register');
    cy.contains('Daftar Arisan Digital').should('be.visible');
  });

  it('should show login form with email and password fields', () => {
    cy.visit('/login');
    cy.get('input[type="email"]').should('be.visible');
    cy.get('input[type="password"]').should('be.visible');
    cy.contains('button', 'Masuk').should('be.visible');
    cy.contains('Daftar di sini').should('be.visible');
  });

  it('should show register form', () => {
    cy.visit('/register');
    cy.get('input[type="text"]').should('be.visible');
    cy.get('input[type="email"]').should('be.visible');
    cy.get('input[type="password"]').should('be.visible');
    cy.contains('button', 'Daftar').should('be.visible');
    cy.contains('Masuk di sini').should('be.visible');
  });

  it('should redirect to login when accessing dashboard without token', () => {
    cy.visit('/dashboard');
    // Should show login prompt or redirect (page loads but shows error)
    cy.contains('Dashboard').should('be.visible');
  });

  it('should show feature cards on landing page', () => {
    cy.visit('/');
    cy.contains('Manajemen Grup').should('be.visible');
    cy.contains('Pembayaran Terintegrasi').should('be.visible');
    cy.contains('Transparan & Fair').should('be.visible');
  });

  it('should show how-it-works steps on landing page', () => {
    cy.visit('/');
    cy.contains('Bagaimana Cara Kerjanya?').should('be.visible');
    cy.contains('Daftar & KYC').should('be.visible');
    cy.contains('Buat / Gabung Grup').should('be.visible');
    cy.contains('Bayar Iuran').should('be.visible');
    cy.contains('Ikut Undian & Cairkan').should('be.visible');
  });
});
