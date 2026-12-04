<template>
  <div class="container py-4">
    <!-- ENCABEZADO Y NAVEGACIÓN -->
    <header class="pb-3 mb-4 border-bottom d-flex justify-content-between align-items-center">
      <h1 class="h3 fw-bold text-primary m-0">Restaurante Admin</h1>
      <ul class="nav nav-pills">
        <li class="nav-item">
          <button 
            class="nav-link" 
            :class="{ active: tabActual === 'menu' }" 
            @click="tabActual = 'menu'"
          >
            Gestión del Menú
          </button>
        </li>
        <li class="nav-item">
          <button 
            class="nav-link" 
            :class="{ active: tabActual === 'pedidos' }" 
            @click="tabActual = 'pedidos'"
          >
            Pedidos ({{ pedidos.length }})
          </button>
        </li>
        <li class="nav-item">
          <button 
            class="nav-link" 
            :class="{ active: tabActual === 'basedatos' }" 
            @click="tabActual = 'basedatos'"
          >
            Base de Datos MySQL
          </button>
        </li>
      </ul>
    </header>

    <!-- PESTAÑA 1: GESTIÓN DEL MENÚ -->
    <main v-if="tabActual === 'menu'">
      <div class="card shadow-sm mb-4">
        <div class="card-header bg-primary text-white">
          <h5 class="card-title m-0">
            {{ editandoId ? 'Editar Platillo' : 'Agregar Nuevo Platillo' }}
          </h5>
        </div>
        <div class="card-body">
          <form @submit.prevent="guardarProducto" class="row g-3">
            <div class="col-md-4">
              <label class="form-label">Nombre</label>
              <input 
                v-model="form.nombre" 
                type="text" 
                class="form-control" 
                placeholder="Ej. Chilaquiles" 
                required 
              />
            </div>

            <div class="col-md-3">
              <label class="form-label">Categoría</label>
              <select v-model="form.categoria" class="form-select" required>
                <option value="" disabled>Seleccionar...</option>
                <option v-for="cat in categorias" :key="cat" :value="cat">{{ cat }}</option>
              </select>
            </div>

            <div class="col-md-2">
              <label class="form-label">Precio ($)</label>
              <input 
                v-model.number="form.precio" 
                type="number" 
                step="0.50" 
                class="form-control" 
                placeholder="0.00" 
                required 
              />
            </div>

            <div class="col-md-3 d-flex align-items-end">
              <div class="form-check mb-2">
                <input 
                  v-model="form.disponible" 
                  class="form-check-input" 
                  type="checkbox" 
                  id="checkDisponible" 
                />
                <label class="form-check-label" for="checkDisponible">Disponible</label>
              </div>
            </div>

            <div class="col-12 d-flex gap-2">
              <button type="submit" class="btn btn-success">
                {{ editandoId ? 'Actualizar' : 'Guardar Platillo' }}
              </button>
              <button v-if="editandoId" type="button" @click="cancelarEdicion" class="btn btn-secondary">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- TABLA DE PRODUCTOS -->
      <div class="card shadow-sm">
        <div class="card-header bg-light d-flex justify-content-between align-items-center">
          <h5 class="m-0">Menú Actual</h5>
          <div class="d-flex align-items-center gap-2">
            <label class="form-label m-0 fw-bold">Filtrar:</label>
            <select v-model="filtroCategoria" class="form-select form-select-sm" style="width: auto;">
              <option value="Todas">Todas</option>
              <option v-for="cat in categorias" :key="cat" :value="cat">{{ cat }}</option>
            </select>
          </div>
        </div>
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover table-striped align-middle m-0">
              <thead class="table-dark">
                <tr>
                  <th>Nombre</th>
                  <th>Categoría</th>
                  <th>Precio</th>
                  <th>Estado</th>
                  <th class="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="producto in productosFiltrados" :key="producto.id">
                  <td class="fw-bold">{{ producto.nombre }}</td>
                  <td><span class="badge bg-secondary">{{ producto.categoria }}</span></td>
                  <td>${{ Number(producto.precio).toFixed(2) }}</td>
                  <td>
                    <span 
                      class="badge" 
                      :class="producto.disponible ? 'bg-success' : 'bg-danger'"
                    >
                      {{ producto.disponible ? 'Disponible' : 'Agotado' }}
                    </span>
                  </td>
                  <td class="text-end">
                    <button @click="cargarEdicion(producto)" class="btn btn-warning btn-sm me-1">
                      Editar
                    </button>
                    <button @click="toggleDisponibilidad(producto)" class="btn btn-info btn-sm text-white me-1">
                      {{ producto.disponible ? 'Desactivar' : 'Activar' }}
                    </button>
                    <button @click="eliminarProducto(producto.id)" class="btn btn-danger btn-sm">
                      Eliminar
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>

    <!-- PESTAÑA 2: PEDIDOS (ANDROID + REGISTRO MANUAL) -->
    <main v-if="tabActual === 'pedidos'">
      <!-- Formulario rápido para guardar pedidos directo en MySQL -->
      <div class="card shadow-sm mb-4">
        <div class="card-header bg-success text-white">
          <h5 class="m-0">Registrar Nuevo Pedido en MySQL</h5>
        </div>
        <div class="card-body">
          <div class="row g-2 align-items-end">
            <div class="col-md-3">
              <label class="form-label">Cliente / Mesa</label>
              <input v-model="nuevoPedido.cliente" type="text" class="form-control" placeholder="Ej. Mesa 2" />
            </div>
            <div class="col-md-3">
              <label class="form-label">Platillo Disponible</label>
              <select v-model="itemTempId" class="form-select">
                <option value="" disabled>Seleccionar...</option>
                <option v-for="p in productosDisponibles" :key="p.id" :value="p.id">
                  {{ p.nombre }} (${{ Number(p.precio).toFixed(2) }})
                </option>
              </select>
            </div>
            <div class="col-md-2">
              <label class="form-label">Cantidad</label>
              <input v-model.number="itemTempCant" type="number" min="1" class="form-control" />
            </div>
            <div class="col-md-2">
              <label class="form-label">Nota / Comentario</label>
              <input v-model="nuevoPedido.comentario" type="text" class="form-control" placeholder="Opcional" />
            </div>
            <div class="col-md-2">
              <button type="button" @click="agregarItemPedido" class="btn btn-primary w-100">
                + Agregar
              </button>
            </div>
          </div>

          <div v-if="nuevoPedido.items.length > 0" class="mt-3 border-top pt-2">
            <ul class="list-group mb-2">
              <li v-for="(it, idx) in nuevoPedido.items" :key="idx" class="list-group-item d-flex justify-content-between">
                <span>{{ it.cantidad }}x {{ it.nombre }}</span>
                <strong>${{ (it.precio * it.cantidad).toFixed(2) }}</strong>
              </li>
            </ul>
            <button @click="guardarPedidoMySQL" class="btn btn-success">
              Guardar Pedido en Base de Datos
            </button>
          </div>
        </div>
      </div>

      <h4 class="mb-3">Pedidos Recibidos (MySQL)</h4>
      <div class="row g-3">
        <div v-for="pedido in pedidos" :key="pedido.id" class="col-md-6">
          <div class="card shadow-sm h-100">
            <div class="card-header bg-dark text-white d-flex justify-content-between">
              <strong>Pedido #{{ pedido.id }}</strong>
              <small>{{ pedido.hora }}</small>
            </div>
            <div class="card-body">
              <p class="card-text mb-1"><strong>Cliente:</strong> {{ pedido.cliente }}</p>
              <ul class="list-group list-group-flush mb-2">
                <li v-for="(item, idx) in pedido.items" :key="idx" class="list-group-item d-flex justify-content-between px-0">
                  <span>{{ item.cantidad }}x {{ item.nombre }}</span>
                  <span>${{ (Number(item.precio) * item.cantidad).toFixed(2) }}</span>
                </li>
              </ul>
              <div v-if="pedido.comentario" class="alert alert-warning p-2 mb-2 fs-7">
                <strong>Nota:</strong> {{ pedido.comentario }}
              </div>
              <p class="text-end fw-bold fs-5 mb-0">Total: ${{ calcularTotalPedido(pedido.items).toFixed(2) }}</p>
            </div>
            <div class="card-footer bg-light">
              <label class="form-label fw-bold">Estado del Pedido:</label>
              <select v-model="pedido.estado" @change="actualizarEstadoPedido(pedido)" class="form-select fw-bold">
                <option value="Pendiente">Pendiente</option>
                <option value="En preparación">En preparación</option>
                <option value="Listo">Listo</option>
                <option value="Entregado">Entregado</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- PESTAÑA 3: INSPECTOR DE TABLAS MYSQL -->
    <main v-if="tabActual === 'basedatos'">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h4 class="m-0">Tablas en MySQL (<code>restaurante_gama</code>)</h4>
        <button @click="cargarDatos" class="btn btn-outline-primary btn-sm">Refrescar desde MySQL</button>
      </div>

      <!-- Tabla platillos -->
      <div class="card shadow-sm mb-4">
        <div class="card-header bg-dark text-white">
          Tabla: <code>platillos</code> ({{ productos.length }} registros)
        </div>
        <div class="table-responsive">
          <table class="table table-bordered table-sm m-0">
            <thead class="table-secondary">
              <tr>
                <th>id (PK)</th>
                <th>nombre</th>
                <th>categoria</th>
                <th>precio</th>
                <th>disponible</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in productos" :key="p.id">
                <td>{{ p.id }}</td>
                <td>{{ p.nombre }}</td>
                <td>{{ p.categoria }}</td>
                <td>${{ Number(p.precio).toFixed(2) }}</td>
                <td>{{ p.disponible ? 1 : 0 }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Tabla pedidos -->
      <div class="card shadow-sm mb-4">
        <div class="card-header bg-dark text-white">
          Tabla: <code>pedidos</code> ({{ pedidos.length }} registros)
        </div>
        <div class="table-responsive">
          <table class="table table-bordered table-sm m-0">
            <thead class="table-secondary">
              <tr>
                <th>id (PK)</th>
                <th>cliente</th>
                <th>hora</th>
                <th>estado</th>
                <th>comentario</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="ped in pedidos" :key="ped.id">
                <td>{{ ped.id }}</td>
                <td>{{ ped.cliente }}</td>
                <td>{{ ped.hora }}</td>
                <td>{{ ped.estado }}</td>
                <td>{{ ped.comentario || 'NULL' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Tabla detalle_pedidos -->
      <div class="card shadow-sm">
        <div class="card-header bg-dark text-white">
          Tabla: <code>detalle_pedidos</code> ({{ detallesPlanos.length }} registros)
        </div>
        <div class="table-responsive">
          <table class="table table-bordered table-sm m-0">
            <thead class="table-secondary">
              <tr>
                <th>id (PK)</th>
                <th>pedido_id (FK)</th>
                <th>platillo_id (FK)</th>
                <th>nombre</th>
                <th>cantidad</th>
                <th>precio</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="det in detallesPlanos" :key="det.id">
                <td>{{ det.id }}</td>
                <td>#{{ det.pedido_id }}</td>
                <td>{{ det.platillo_id ?? 'NULL' }}</td>
                <td>{{ det.nombre }}</td>
                <td>{{ det.cantidad }}</td>
                <td>${{ Number(det.precio).toFixed(2) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'

const API_URL = 'https://restauranteapp-g6kl.onrender.com/api'

const tabActual = ref('menu')
const filtroCategoria = ref('Todas')
const categorias = ref(['Antojitos', 'Platos Fuertes', 'Bebidas'])

const productos = ref([])
const pedidos = ref([])

// Cargar platillos y pedidos reales desde Laravel + MySQL
const cargarDatos = async () => {
  try {
    const [resProd, resPed] = await Promise.all([
      fetch(`${API_URL}/platillos`),
      fetch(`${API_URL}/pedidos`)
    ])

    const dataProd = await resProd.json()
    productos.value = dataProd.map(p => ({
      ...p,
      precio: Number(p.precio),
      disponible: Boolean(p.disponible)
    }))

    pedidos.value = await resPed.json()
  } catch (error) {
    console.error('Error conectando con Laravel API:', error)
  }
}

onMounted(cargarDatos)

// --- LÓGICA DEL MENÚ (MYSQL) ---
const form = ref({ nombre: '', categoria: '', precio: null, disponible: true })
const editandoId = ref(null)

const productosFiltrados = computed(() => {
  if (filtroCategoria.value === 'Todas') return productos.value
  return productos.value.filter(p => p.categoria === filtroCategoria.value)
})

const productosDisponibles = computed(() => productos.value.filter(p => p.disponible))

const guardarProducto = async () => {
  if (editandoId.value) {
    await fetch(`${API_URL}/platillos/${editandoId.value}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(form.value)
    })
  } else {
    await fetch(`${API_URL}/platillos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(form.value)
    })
  }
  resetForm()
  await cargarDatos()
}

const cargarEdicion = (producto) => {
  editandoId.value = producto.id
  form.value = { ...producto }
}

const toggleDisponibilidad = async (producto) => {
  await fetch(`${API_URL}/platillos/${producto.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({ disponible: !producto.disponible })
  })
  await cargarDatos()
}

const eliminarProducto = async (id) => {
  await fetch(`${API_URL}/platillos/${id}`, {
    method: 'DELETE',
    headers: { 'Accept': 'application/json' }
  })
  await cargarDatos()
}

const cancelarEdicion = () => resetForm()

const resetForm = () => {
  form.value = { nombre: '', categoria: '', precio: null, disponible: true }
  editandoId.value = null
}

// --- LÓGICA DE PEDIDOS (MYSQL) ---
const nuevoPedido = ref({ cliente: '', comentario: '', items: [] })
const itemTempId = ref('')
const itemTempCant = ref(1)

const agregarItemPedido = () => {
  const prod = productos.value.find(p => p.id === itemTempId.value)
  if (!prod || itemTempCant.value < 1) return

  nuevoPedido.value.items.push({
    platillo_id: prod.id,
    nombre: prod.nombre,
    cantidad: itemTempCant.value,
    precio: Number(prod.precio)
  })
  itemTempId.value = ''
  itemTempCant.value = 1
}

const guardarPedidoMySQL = async () => {
  if (!nuevoPedido.value.cliente.trim() || nuevoPedido.value.items.length === 0) {
    alert('Escribe el cliente/mesa y agrega al menos un platillo.')
    return
  }

  await fetch(`${API_URL}/pedidos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify(nuevoPedido.value)
  })

  nuevoPedido.value = { cliente: '', comentario: '', items: [] }
  await cargarDatos()
}

const actualizarEstadoPedido = async (pedido) => {
  await fetch(`${API_URL}/pedidos/${pedido.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({ estado: pedido.estado })
  })
}

const calcularTotalPedido = (items) => {
  return (items || []).reduce((acc, item) => acc + (Number(item.precio) * item.cantidad), 0)
}

// Vista plana de detalle_pedidos para la pestaña Base de Datos
const detallesPlanos = computed(() => {
  return pedidos.value.flatMap(p => p.items || [])
})
</script>
