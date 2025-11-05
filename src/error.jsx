// Error.jsx

import React from 'react';

/**
 * A cute, minimal error component.
 * Informs the user of an error and provides next steps.
 */
function ErrorComponent() {

  // Function to handle the page reload
  const handleReload = () => {
    window.location.reload();
  };

  // --- Styles ---

  const pageStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    backgroundColor: '#FFF5F7', // Very light pink background
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    padding: '20px',
    boxSizing: 'border-box' // Ensures padding doesn't break layout
  };

  const cardStyle = {
    backgroundColor: '#FFFFFF', // White card
    padding: '40px',
    borderRadius: '16px', // Cute rounded corners
    boxShadow: '0 8px 24px rgba(233, 30, 99, 0.1)', // Soft pink shadow
    textAlign: 'center',
    maxWidth: '450px',
    width: '100%'
  };

  const headerStyle = {
    fontSize: '2.5rem',
    color: '#E91E63', // Vibrant pink
    margin: '0 0 16px 0',
  };

  const messageStyle = {
    fontSize: '1.1rem',
    color: '#555',
    lineHeight: '1.6',
    marginBottom: '32px',
  };

  const buttonStyle = {
    backgroundColor: '#E91E63', // Pink button
    color: '#FFFFFF',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '8px',
    fontSize: '1rem',
    cursor: 'pointer',
    fontWeight: 'bold',
    transition: 'background-color 0.3s ease',
  };

  const supportStyle = {
    marginTop: '24px',
    fontSize: '0.9rem',
    color: '#888',
  };

  const phoneStyle = {
    fontWeight: 'bold',
    color: '#333',
  };

  return (
    <div style={pageStyle}>
      <div style={cardStyle}>
        <h1 style={headerStyle}>Oops! 🥺</h1>
        <p style={messageStyle}>
          Something went wrong on our end. 
          Please try reloading the page.
        </p>
        
        <button 
          style={buttonStyle} 
          onClick={handleReload}
          // Add a little hover effect inline
          onMouseOver={e => e.currentTarget.style.backgroundColor = '#C2185B'}
          onMouseOut={e => e.currentTarget.style.backgroundColor = '#E91E63'}
        >
          Reload Page
        </button>

        <p style={supportStyle}>
          If the problem continues, please contact tech support at:
          <br />
          <span style={phoneStyle}>+91 9798926945</span>
        </p>
      </div>
    </div>
  );
}

export default ErrorComponent;