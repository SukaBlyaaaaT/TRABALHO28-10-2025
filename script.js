const API = 'https://fakestoreapi.com';
const LOG_URL = 'https://www.piway.com.br/unoesc/api/logs/431682';

async function log(message, data = null) {
  try {
    const payload = {
      timestamp: new Date().toISOString(),
      message: message,
      ...(data ? { data } : {})
    };

    await fetch(LOG_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (err) {
    console.error('Erro ao enviar log:', err);
  }
}

const productsRow = document.getElementById('productsRow');
const categoriesList = document.getElementById('categoriesList');
const btnAll = document.getElementById('btn-all');
const refreshBtn = document.getElementById('refreshBtn');
const resultCount = document.getElementById('resultCount');
const searchInput = document.getElementById('searchInput');
const heroBrowse = document.getElementById('heroBrowse');
const heroRandom = document.getElementById('heroRandom');
let productsCache = [];
let categoriesCache = [];
const productModal = new bootstrap.Modal(document.getElementById('productModal'), {});

async function fetchProducts(){
  await log('Buscando produtos...');
  const res = await fetch(`${API}/products`);
  const data = await res.json();
  await log(`Produtos carregados (${data.length})`);
  productsCache = data;
  renderProducts(data);
}

async function fetchCategories(){
  await log('Buscando categorias...');
  const res = await fetch(`${API}/products/categories`);
  const data = await res.json();
  await log('Categorias carregadas', data);
  categoriesCache = data;
  renderCategories(data);
}

async function fetchCategory(category){
  await log(`Buscando categoria: ${category}`);
  const res = await fetch(`${API}/products/category/${encodeURIComponent(category)}`);
  const data = await res.json();
  await log(`Produtos da categoria "${category}": ${data.length}`);
  renderProducts(data);
}

async function fetchProductById(id){
  await log(`Buscando produto ID=${id}`);
  const res = await fetch(`${API}/products/${id}`);
  const data = await res.json();
  await log(`Produto carregado: ${data.title}`);
  openModal(data);
}

function renderCategories(list){
  categoriesList.innerHTML = '';
  list.forEach(cat=>{
    const li = document.createElement('li');
    li.innerHTML = `<a class="dropdown-item" href="#" data-cat="${cat}">${capitalize(cat)}</a>`;
    categoriesList.appendChild(li);
  });
  const items = categoriesList.querySelectorAll('.dropdown-item');
  items.forEach(i=>i.addEventListener('click',e=>{
    e.preventDefault();
    const cat = i.getAttribute('data-cat');
    log(`Categoria clicada: ${cat}`);
    fetchCategory(cat);
  }));
}

function renderProducts(list){
  productsRow.innerHTML = '';
  if(!Array.isArray(list) || list.length===0){
    log('Nenhum produto encontrado.');
    productsRow.innerHTML = `<div class="col-12"><div class="p-4 bg-white rounded-3 text-center">Nenhum produto encontrado.</div></div>`;
    resultCount.textContent = '0 produtos';
    return;
  }
  resultCount.textContent = `${list.length} produtos`;
  log(`Renderizando ${list.length} produtos...`);
  list.forEach(p=>{
    const col = document.createElement('div');
    col.className = 'col-12 col-sm-6 col-md-4 col-lg-3';
    col.innerHTML = `
      <div class="card card-product h-100">
        <img src="${p.image}" class="card-img-top product-img" alt="${escapeHtml(p.title)}">
        <div class="card-body d-flex flex-column">
          <h5 class="card-title mb-2" title="${escapeHtml(p.title)}">${truncate(p.title,55)}</h5>
          <p class="mb-2 text-gold">R$ ${formatPrice(p.price)}</p>
          <p class="text-muted small mb-3">${truncate(p.description,80)}</p>
          <div class="mt-auto d-flex justify-content-between align-items-center">
            <button class="btn btn-outline-primary btn-sm" data-id="${p.id}"><i class="bi-eye"></i> Ver</button>
            <button class="btn btn-gold btn-sm" data-id-add="${p.id}"><i class="bi-cart-plus"></i></button>
          </div>
        </div>
      </div>
    `;
    productsRow.appendChild(col);
  });
  const viewBtns = productsRow.querySelectorAll('button[data-id]');
  viewBtns.forEach(b=>b.addEventListener('click',e=>{
    const id = e.currentTarget.getAttribute('data-id');
    log(`Ver produto ID=${id}`);
    fetchProductById(id);
  }));
  const addBtns = productsRow.querySelectorAll('button[data-id-add]');
  addBtns.forEach(b=>b.addEventListener('click',e=>{
    const id = e.currentTarget.getAttribute('data-id-add');
    log(`Adicionar ao carrinho ID=${id}`);
    simulateAddToCart(id);
  }));
}

function openModal(p){
  log(`Abrindo modal para produto: ${p.title}`);
  document.getElementById('modalImage').src = p.image;
  document.getElementById('modalTitle').textContent = p.title;
  document.getElementById('modalDesc').textContent = p.description;
  document.getElementById('modalPrice').textContent = `R$ ${formatPrice(p.price)}`;
  document.getElementById('modalCategory').textContent = capitalize(p.category);
  productModal.show();
}

function simulateAddToCart(id){
  const item = productsCache.find(x=>String(x.id)===String(id)) || {};
  const name = item.title || 'Produto';
  log(`Produto adicionado ao carrinho: ${name}`);
  const toast = document.createElement('div');
  toast.className = 'position-fixed bottom-0 end-0 p-3';
  toast.style.zIndex = 9999;
  toast.innerHTML = `<div class="toast align-items-center text-bg-success border-0 show" role="alert" aria-live="assertive" 
  aria-atomic="true"><div class="d-flex"><div class="toast-body">Adicionado: ${truncate(name,40)}</div><button type="button" 
  class="btn-close btn-close-white me-2 m-auto" aria-label="Close"></button></div></div>`;
  document.body.appendChild(toast);
  const closeBtn = toast.querySelector('.btn-close');
  closeBtn.addEventListener('click',()=>toast.remove());
  setTimeout(()=>{ if(document.body.contains(toast)) toast.remove(); },2800);
}

function truncate(text, n){
  if(!text) return '';
  return text.length>n?text.slice(0,n-1)+'…':text;
}
function capitalize(s){
  return typeof s === 'string' && s.length? s.charAt(0).toUpperCase()+s.slice(1): s;
}
function formatPrice(n){
  const num = Number(n) || 0;
  return num.toFixed(2).replace('.',',');
}
function escapeHtml(unsafe){
  return unsafe.replace(/[&<"'>]/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m];});
}

btnAll.addEventListener('click',()=>{ log('Botão "Todos" clicado'); fetchProducts(); });
refreshBtn.addEventListener('click',()=>{ log('Botão "Atualizar" clicado'); fetchProducts(); fetchCategories(); });
heroBrowse.addEventListener('click',()=>{ log('Clique em "Browse"'); window.scrollTo({top:document.querySelector('main').offsetTop-80,behavior:'smooth'}); });
heroRandom.addEventListener('click',()=>{
  if(!productsCache.length) return;
  const idx = Math.floor(Math.random()*productsCache.length);
  log(`Produto aleatório ID=${productsCache[idx].id}`);
  fetchProductById(productsCache[idx].id);
});
searchInput.addEventListener('input',e=>{
  const q = e.target.value.trim().toLowerCase();
  log(`Pesquisa: "${q}"`);
  if(!q) return renderProducts(productsCache);
  const filtered = productsCache.filter(p=>p.title.toLowerCase().includes(q));
  renderProducts(filtered);
});

window.addEventListener('DOMContentLoaded',async()=>{
  await log('Página carregada - iniciando fetch inicial');
  await Promise.all([fetchProducts(),fetchCategories()]);
  await log('Inicialização concluída');
});

const MATRICULA = '431682'
const API_NAME = 'fakestoreapi'
const LOG_API_BASE = 'https://www.piway.com.br/unoesc/api'

async function listarLogs() {
  try {
    const res = await fetch(`${LOG_API_BASE}/logs/${MATRICULA}`)
    const data = await res.json()
    console.log('Logs:', data)
    renderLogs(data)
  } catch (error) {
    console.error('Erro ao listar logs:', error)
  }
}

async function inserirLog(metodo, resultado) {
  try {
    const url = `${LOG_API_BASE}/inserir/log/${MATRICULA}/${API_NAME}/${encodeURIComponent(metodo)}/${encodeURIComponent(resultado)}`
    const res = await fetch(url)
    const text = await res.text()
    console.log(`Log inserido (${metodo}):`, text)
    listarLogs()
  } catch (error) {
    console.error('Erro ao inserir log:', error)
  }
}

async function excluirLog(idLog) {
  try {
    const url = `${LOG_API_BASE}/excluir/log/${idLog}/aluno/${MATRICULA}`
    const res = await fetch(url)
    const text = await res.text()
    console.log(`Log ${idLog} excluido:`, text)
    listarLogs()
  } catch (error) {
    console.error('Erro ao excluir log:', error)
  }
}

function renderLogs(list) {
  const logsContainer = document.getElementById('logsContainer')
  logsContainer.innerHTML = ''
  if (!Array.isArray(list) || list.length === 0) {
    logsContainer.innerHTML = '<p>Nenhum log encontrado.</p>'
    return
  }
  list.forEach(log => {
    const div = document.createElement('div')
    div.className = 'border p-2 mb-2 rounded bg-light'
    div.innerHTML = `
      <p><b>ID:</b> ${log.idlog}</p>
      <p><b>API:</b> ${log.api}</p>
      <p><b>Metodo:</b> ${log.metodo}</p>
      <p><b>Resultado:</b> ${log.resultado}</p>
      <button class="btn btn-danger btn-sm" onclick="excluirLog(${log.idlog})">Excluir</button>
    `
    logsContainer.appendChild(div)
  })
}

async function fetchProducts() {
  const res = await fetch(`${API}/products`)
  const data = await res.json()
  productsCache = data
  renderProducts(data)
  inserirLog('fetchProducts', `${data.length} produtos`)
}

async function fetchCategory(category) {
  const res = await fetch(`${API}/products/category/${encodeURIComponent(category)}`)
  const data = await res.json()
  renderProducts(data)
  inserirLog('fetchCategory', `${category} (${data.length} produtos)`)
}

async function fetchProductById(id) {
  const res = await fetch(`${API}/products/${id}`)
  const data = await res.json()
  openModal(data)
  inserirLog('fetchProductById', data.title)
}

function simulateAddToCart(id) {
  const item = productsCache.find(x => String(x.id) === String(id)) || {}
  const name = item.title || 'Produto'
  const toast = document.createElement('div')
  toast.className = 'position-fixed bottom-0 end-0 p-3'
  toast.style.zIndex = 9999
  toast.innerHTML = `
    <div class="toast align-items-center text-bg-success border-0 show" role="alert">
      <div class="d-flex">
        <div class="toast-body">Adicionado: ${truncate(name, 40)}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" aria-label="Close"></button>
      </div>
    </div>`
  document.body.appendChild(toast)
  const closeBtn = toast.querySelector('.btn-close')
  closeBtn.addEventListener('click', () => toast.remove())
  setTimeout(() => { if (document.body.contains(toast)) toast.remove() }, 2800)
  inserirLog('simulateAddToCart', name)
}

window.addEventListener('DOMContentLoaded', () => {
  listarLogs()
})
