// Mounts the React application and router in the browser.
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import AppRouter from './router/AppRouter';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><BrowserRouter><AppRouter /></BrowserRouter></React.StrictMode>,
);
