import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './page';
import {AccessGate} from './access';
import './globals.css';
createRoot(document.getElementById('root')!).render(<AccessGate>{role=><App role={role}/>}</AccessGate>);
