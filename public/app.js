'use strict';

const form = document.querySelector('#shorten-form');
const originalInput = document.querySelector('#original-url');
const submitButton = document.querySelector('#submit-button');
const status = document.querySelector('#status');
const result = document.querySelector('#result');
const shortInput = document.querySelector('#short-url');
const copyButton = document.querySelector('#copy-button');
const refreshButton = document.querySelector('#refresh-button');
const openLink = document.querySelector('#open-link');
const clickCount = document.querySelector('#click-count');
let currentCode = null;

function showStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle('error', isError);
}

async function requestApi(path, options = {}) {
  // Limita o tempo de espera para não bloquear a interface indefinidamente.
  let response;
  try {
    response = await fetch(path, { ...options, signal: AbortSignal.timeout(10000) });
  } catch {
    throw new Error('Não foi possível acessar a API. Verifique se o servidor está em execução.');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data?.message;
    const detail = Array.isArray(message) ? message.join(' ') : message;
    if (response.status >= 500) {
      throw new Error('O servidor encontrou um problema. Tente novamente.');
    }
    throw new Error(typeof detail === 'string' ? detail : `Erro HTTP ${response.status}.`);
  }
  if (!data) throw new Error('A API retornou uma resposta inválida.');
  return data;
}

function renderResult(data) {
  // Valida os dados retornados pela API.
  if (typeof data.shortCode !== 'string' || !/^[A-Za-z0-9_-]{8}$/.test(data.shortCode) ||
      !Number.isSafeInteger(data.clicks) || data.clicks < 0) {
    throw new Error('A API retornou dados de link inválidos.');
  }
  if (typeof data.shortUrl !== 'string') {
    throw new Error('A API retornou um endereço inválido.');
  }
  const shortUrl = new URL(data.shortUrl);
  if (!['http:', 'https:'].includes(shortUrl.protocol) || shortUrl.username || shortUrl.password ||
      shortUrl.pathname !== `/${data.shortCode}` || shortUrl.search || shortUrl.hash) {
    throw new Error('A API retornou um endereço inválido.');
  }
  currentCode = data.shortCode;
  shortInput.value = shortUrl.href;
  openLink.href = shortUrl.href;
  clickCount.textContent = String(data.clicks);
  result.hidden = false;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  // Impede envios duplicados enquanto a criação está em andamento.
  if (submitButton.disabled) return;
  const originalUrl = originalInput.value.trim();
  if (!/^https?:\/\//i.test(originalUrl)) {
    showStatus('Informe uma URL que comece com http:// ou https://.', true);
    originalInput.focus();
    return;
  }

  currentCode = null;
  result.hidden = true;
  submitButton.disabled = true;
  form.setAttribute('aria-busy', 'true');
  submitButton.textContent = 'Encurtando…';
  showStatus('Criando seu link…');
  try {
    const data = await requestApi('/api/urls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ originalUrl }),
    });
    renderResult(data);
    showStatus('Link encurtado com sucesso.');
  } catch (error) {
    showStatus(error.message, true);
  } finally {
    submitButton.disabled = false;
    form.removeAttribute('aria-busy');
    submitButton.textContent = 'Encurtar ↗';
  }
});

copyButton.addEventListener('click', async () => {
  if (!currentCode) return;
  const value = shortInput.value;
  const code = currentCode;
  try {
    await navigator.clipboard.writeText(value);
    if (currentCode === code) showStatus('Link copiado para a área de transferência.');
  } catch {
    // Se o navegador bloquear a área de transferência, permite cópia manual.
    if (currentCode !== code) return;
    shortInput.focus();
    shortInput.select();
    showStatus('Link selecionado. Use Ctrl+C ou a opção de copiar do navegador.');
  }
});

refreshButton.addEventListener('click', async () => {
  const code = currentCode;
  if (!code || refreshButton.disabled) return;
  refreshButton.disabled = true;
  showStatus('Consultando acessos…');
  try {
    const data = await requestApi(`/api/urls/${encodeURIComponent(code)}`);
    // Ignora a resposta se outro link foi criado enquanto a consulta estava em andamento.
    if (currentCode !== code) return;
    if (data.shortCode !== code) throw new Error('A API retornou um código diferente do solicitado.');
    renderResult(data);
    showStatus('Contador de acessos atualizado.');
  } catch (error) {
    if (currentCode === code) showStatus(error.message, true);
  } finally {
    refreshButton.disabled = false;
  }
});
