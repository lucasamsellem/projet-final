import http from 'http';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { students } from './data/data.js';
import { formatDate } from './utils/utils.js';
import pug from 'pug';
import { parse } from 'querystring';

dotenv.config();
const PORT = process.env.APP_PORT || 3000;
const HOST = process.env.APP_HOST || '127.0.0.1';
const BASE_URL = `http://${HOST}:${PORT}`;

const compilePug = (viewName, locals = {}) => {
  const compiledFunction = pug.compileFile(path.join(process.cwd(), 'view', `${viewName}.pug`));
  return compiledFunction(locals);
};

let lastToast = null;

const server = http.createServer((req, res) => {
  const isGet = req.method === 'GET';
  const isPost = req.method === 'POST';

  if (req.url === '/' && isGet) {
    const html = compilePug('home', { title: 'Formulaire', toast: lastToast });
    lastToast = null;

    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(html);
    return;
  }

  if (req.url === '/users' && isGet) {
    const html = compilePug('users', {
      title: 'Liste des étudiants',
      students,
      formatDate,
      toast: lastToast,
    });

    lastToast = null;

    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(html);
    return;
  }

  // Ajouter un étudiant
  if (req.url === '/add-student' && isPost) {
    let body = '';

    req.on('data', (chunk) => (body += chunk.toString()));

    req.on('end', () => {
      const parsed = parse(body);
      const newStudent = {
        name: parsed.name,
        birth: parsed.birth,
      };

      students.push(newStudent);

      lastToast = `✅ Étudiant ${parsed.name} ajouté`;

      res.writeHead(302, { Location: '/users' });
      res.end();
    });
    return;
  }

  if (req.url === '/delete-student' && isPost) {
    let body = '';

    req.on('data', (chunk) => (body += chunk.toString()));
    req.on('end', () => {
      const parsed = parse(body);
      const studentName = parsed.name;
      const index = students.findIndex((s) => s.name === studentName);

      if (index !== -1) {
        students.splice(index, 1);
        lastToast = `🗑️ Étudiant ${studentName} supprimé`;
      }

      res.writeHead(302, { Location: '/users' });
      res.end();
    });
    return;
  }

  if (req.url.startsWith('/edit-student') && isGet) {
    const urlObj = new URL(req.url, BASE_URL);
    const studentName = urlObj.searchParams.get('name');

    const student = students.find((s) => s.name === studentName);

    if (!student) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Étudiant introuvable');
      return;
    }

    const html = compilePug('edit', {
      title: 'Modifier étudiant',
      student,
      toast: lastToast,
    });

    lastToast = null;

    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(html);
    return;
  }

  if (req.url === '/edit-student' && isPost) {
    let body = '';

    req.on('data', (chunk) => (body += chunk.toString()));

    req.on('end', () => {
      const parsed = parse(body);
      const originalName = parsed.originalName;
      const student = students.find((s) => s.name === originalName);

      if (student) {
        student.name = parsed.name;
        student.birth = parsed.birth;
        lastToast = `✏️ Étudiant ${originalName} modifié`;
      }

      res.writeHead(302, { Location: '/users' });
      res.end();
    });
    return;
  }

  if (req.url === '/assets/css/style.css' && isGet) {
    const cssPath = path.join(process.cwd(), 'assets', 'css', 'style.css');

    fs.readFile(cssPath, (err, data) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('CSS file not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/css' });
      res.end(data);
    });
    return;
  }

  // 404 pour toutes les autres routes
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Page not found');
});

server.listen(PORT, HOST, () => {
  console.log(`Server running at ${BASE_URL}`);
});
