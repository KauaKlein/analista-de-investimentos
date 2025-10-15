// frontend/src/App.tsx
import React from 'react';
import RIForm from './components/RIForm'; // <--- O CAMINHO DEVE ESTAR CORRETO

function App() {
  // Verifique se o RIForm está sendo retornado
  return (
    <div className="App">
      <RIForm /> 
    </div>
  );
}

export default App;