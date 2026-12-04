const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8000;
const DB_FILE = path.join(__dirname, 'db.json');

app.use(cors());
app.use(express.json());

const datosIniciales = {
  usuarios: [
    {
      id: 1,
      nombre: 'Administrador',
      email: 'admin@restaurante.com',
      password: '123456'
    }
  ],
  platillos: [
    {
      id: 1,
      nombre: 'Chilaquiles',
      descripcion: 'Chilaquiles verdes o rojos con crema, queso y cebolla',
      precio: 75.0,
      categoria: 'Antojitos',
      disponible: true,
      imagenUrl: 'https://images.unsplash.com/photo-1599974579688-8dbdd335c77f?w=400'
    },
    {
      id: 2,
      nombre: 'Tamales de picadillo',
      descripcion: 'Tamal tradicional relleno de picadillo sazonado',
      precio: 35.0,
      categoria: 'Antojitos',
      disponible: true,
      imagenUrl: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=400'
    },
    {
      id: 3,
      nombre: 'Pozole verde',
      descripcion: 'Pozole estilo tradicional servido con rábanos, lechuga y tostadas',
      precio: 110.0,
      categoria: 'Platos Fuertes',
      disponible: true,
      imagenUrl: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400'
    },
    {
      id: 4,
      nombre: 'Empanadas',
      descripcion: 'Orden de empanadas doradas acompañadas de salsa',
      precio: 45.0,
      categoria: 'Antojitos',
      disponible: true,
      imagenUrl: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400'
    },
    {
      id: 5,
      nombre: 'Tostadas',
      descripcion: 'Tostadas crujientes preparadas con frijoles, crema y queso',
      precio: 50.0,
      categoria: 'Antojitos',
      disponible: true,
      imagenUrl: 'https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?w=400'
    }
  ],
  pedidos: []
};

function leerDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(datosIniciales, null, 2), 'utf8');
  }
  const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  if (!Array.isArray(data.pedidos)) {
    data.pedidos = [];
  }
  return data;
}

function guardarDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

app.get('/', (req, res) => {
  res.json({ ok: true, mensaje: 'API Restaurante funcionando' });
});

app.post('/api/login', (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = (req.body.password || '').trim();

  const db = leerDB();
  const usuario = db.usuarios.find(
    (u) => u.email.toLowerCase() === email && u.password === password
  );

  if (!usuario) {
    return res.status(401).json({
      success: false,
      mensaje: 'Correo o contraseña incorrectos'
    });
  }

  res.json({
    success: true,
    mensaje: 'Inicio de sesión exitoso',
    token: 'token-restaurante-2026',
    usuario: {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email
    }
  });
});

app.get('/api/platillos', (req, res) => {
  const db = leerDB();
  res.json(db.platillos);
});

app.post('/api/platillos', (req, res) => {
  const db = leerDB();
  const nuevoId =
    db.platillos.length > 0
      ? Math.max(...db.platillos.map((p) => Number(p.id) || 0)) + 1
      : 1;

  const nuevoPlatillo = {
    ...req.body,
    id: nuevoId,
    precio: Number(req.body.precio) || 0,
    disponible: req.body.disponible !== undefined ? req.body.disponible : true
  };

  db.platillos.push(nuevoPlatillo);
  guardarDB(db);
  res.status(201).json(nuevoPlatillo);
});

app.put('/api/platillos/:id', (req, res) => {
  const db = leerDB();
  const id = Number(req.params.id);
  const index = db.platillos.findIndex((p) => Number(p.id) === id);

  if (index === -1) {
    return res.status(404).json({ mensaje: 'Platillo no encontrado' });
  }

  db.platillos[index] = {
    ...db.platillos[index],
    ...req.body,
    id: id,
    precio: req.body.precio !== undefined ? Number(req.body.precio) : db.platillos[index].precio
  };

  guardarDB(db);
  res.json(db.platillos[index]);
});

app.delete('/api/platillos/:id', (req, res) => {
  const db = leerDB();
  const id = Number(req.params.id);
  const filtrados = db.platillos.filter((p) => Number(p.id) !== id);

  if (filtrados.length === db.platillos.length) {
    return res.status(404).json({ mensaje: 'Platillo no encontrado' });
  }

  db.platillos = filtrados;
  guardarDB(db);
  res.json({ mensaje: 'Platillo eliminado correctamente' });
});

app.get('/api/pedidos', (req, res) => {
  const db = leerDB();
  res.json(db.pedidos);
});

app.post('/api/pedidos', (req, res) => {
  const db = leerDB();
  const nuevoId =
    db.pedidos.length > 0
      ? Math.max(...db.pedidos.map((p) => Number(p.id) || 0)) + 1
      : 1;

  const nuevoPedido = {
    id: nuevoId,
    cliente: req.body.cliente || 'Cliente',
    comentario: req.body.comentario || '',
    estado: req.body.estado || 'Pendiente',
    hora: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    items: Array.isArray(req.body.items) ? req.body.items : []
  };

  db.pedidos.push(nuevoPedido);
  guardarDB(db);
  res.status(201).json(nuevoPedido);
});

app.put('/api/pedidos/:id', (req, res) => {
  const db = leerDB();
  const id = Number(req.params.id);
  const index = db.pedidos.findIndex((p) => Number(p.id) === id);

  if (index === -1) {
    return res.status(404).json({ mensaje: 'Pedido no encontrado' });
  }

  db.pedidos[index] = {
    ...db.pedidos[index],
    ...req.body,
    id: id
  };

  guardarDB(db);
  res.json(db.pedidos[index]);
});

app.listen(PORT, '0.0.0.0', () => {
  leerDB();
  console.log(`Servidor API corriendo en http://0.0.0.0:${PORT}/api`);
});