import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './styles/App.css'

// 删除这行：window.PIXI = require('pixi.js');
// 在浏览器环境中不能使用 require，而且 PIXI 7.x 会自动注册到全局

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)