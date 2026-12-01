import "./colaboracion.css";
import { findPais, PAISES, type Pais } from "./paises";

const app = document.getElementById("app")!;
const LOGO_URL = "/web/media/logo-dark.png";
const MAX_FILE_BYTES = 2.5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

interface FormState {
  nombre: string;
  apellido: string;
  pais: string;
  prefijoOverride: string;
  telefono: string;
  email: string;
  comprobanteNombre: string | null;
  comprobanteMime: string | null;
  comprobanteData: string | null;
}

const state: FormState = {
  nombre: "",
  apellido: "",
  pais: "ES",
  prefijoOverride: "",
  telefono: "",
  email: "",
  comprobanteNombre: null,
  comprobanteMime: null,
  comprobanteData: null,
};

let submitting = false;
let errorMsg = "";
let done = false;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function paisActual(): Pais {
  return findPais(state.pais) ?? PAISES[0];
}

function prefijoActual(): string {
  const pais = paisActual();
  if (pais.codigo === "OTHER" && state.prefijoOverride.trim()) {
    const raw = state.prefijoOverride.trim();
    return raw.startsWith("+") ? raw.slice(0, 10) : `+${raw}`.slice(0, 10);
  }
  return pais.prefijo;
}

function paisOptions(): string {
  return PAISES.map(
    (p) =>
      `<option value="${p.codigo}"${p.codigo === state.pais ? " selected" : ""}>${escapeHtml(p.nombre)}</option>`,
  ).join("");
}

function renderSuccess(): void {
  app.innerHTML = `
    <header class="colab-brand">
      <img class="colab-brand__logo" src="${LOGO_URL}" alt="Ocote" width="52" height="52" />
      <p class="colab-brand__eyebrow">Ocote × 28</p>
      <h1 class="colab-brand__title">Listo</h1>
    </header>
    <div class="colab-success">
      <div class="colab-success__mark" aria-hidden="true">✓</div>
      <h2>Registro recibido</h2>
      <p>Te contactaremos pronto para confirmar tu plaza del 7 de diciembre.</p>
    </div>
    <p class="colab-footer">Ocote · Calle Libertad 5, Madrid</p>
  `;
}

function renderForm(): void {
  if (done) {
    renderSuccess();
    return;
  }

  const pais = paisActual();
  const fileLabel = state.comprobanteNombre
    ? `<p class="upload__name">${escapeHtml(state.comprobanteNombre)}</p>
       <button type="button" class="upload__clear" id="clear-file">Quitar archivo</button>`
    : `<p class="field__hint">Opcional · JPG, PNG o PDF · máx. 2,5 MB</p>`;

  app.innerHTML = `
    <header class="colab-brand">
      <img class="colab-brand__logo" src="${LOGO_URL}" alt="Ocote" width="52" height="52" />
      <p class="colab-brand__eyebrow">Colaboración</p>
      <h1 class="colab-brand__title">28 <em>×</em> Ocote</h1>
      <p class="colab-brand__meta">
        Mariano de la 28 &amp; Marco Campos<br />
        <strong>7 de diciembre</strong> · Ocote Madrid
      </p>
    </header>

    <p class="colab-intro">
      Déjanos tus datos para reservar plaza. Si ya tienes el anticipo, sube el comprobante.
    </p>

    <form class="colab-form" id="reserva-form" novalidate>
      <div class="field-row">
        <label class="field">
          <span class="field__label">Nombre</span>
          <input class="input" type="text" name="nombre" autocomplete="given-name"
            required maxlength="100" value="${escapeHtml(state.nombre)}" placeholder="Tu nombre" />
        </label>
        <label class="field">
          <span class="field__label">Apellido</span>
          <input class="input" type="text" name="apellido" autocomplete="family-name"
            required maxlength="100" value="${escapeHtml(state.apellido)}" placeholder="Tu apellido" />
        </label>
      </div>

      <label class="field">
        <span class="field__label">País</span>
        <div class="select-wrap">
          <select class="select" name="pais" required>
            ${paisOptions()}
          </select>
        </div>
      </label>

      <label class="field">
        <span class="field__label">Móvil</span>
        <div class="phone-row${pais.codigo === "OTHER" ? " phone-row--other" : ""}">
          ${
            pais.codigo === "OTHER"
              ? `<input class="input phone-prefix-input" type="text" name="prefijo" inputmode="tel"
                   maxlength="10" value="${escapeHtml(state.prefijoOverride || "+")}" placeholder="+XX" aria-label="Prefijo" />`
              : `<span class="phone-prefix" id="phone-prefix" aria-hidden="true">${escapeHtml(pais.prefijo)}</span>`
          }
          <input class="input" type="tel" name="telefono" autocomplete="tel-national"
            inputmode="tel" required maxlength="30"
            value="${escapeHtml(state.telefono)}" placeholder="612 345 678" />
        </div>
      </label>

      <label class="field">
        <span class="field__label">Correo electrónico</span>
        <input class="input" type="email" name="email" autocomplete="email"
          required maxlength="255" value="${escapeHtml(state.email)}"
          placeholder="tu@email.com" />
      </label>

      <div class="hp-field" aria-hidden="true">
        <label>Empresa<input type="text" name="empresa" tabindex="-1" autocomplete="off" /></label>
      </div>

      <div class="field">
        <span class="field__label">Comprobante de anticipo</span>
        <div class="upload" id="upload-box">
          <p style="margin:0;color:var(--fg-muted);font-size:0.85rem">
            Si ya pagaste el anticipo, súbelo aquí.
          </p>
          <button type="button" class="upload__btn" id="pick-file">Subir comprobante</button>
          <input class="upload__file" type="file" id="file-input"
            accept="image/jpeg,image/png,image/webp,application/pdf" />
          ${fileLabel}
        </div>
      </div>

      ${errorMsg ? `<p class="colab-error" role="alert">${escapeHtml(errorMsg)}</p>` : ""}

      <div class="colab-form__actions">
        <button type="submit" class="btn btn--primary btn--block" ${submitting ? "disabled" : ""}>
          ${submitting ? "Enviando…" : "Enviar registro"}
        </button>
      </div>
    </form>

    <p class="colab-footer">
      Te contactaremos nosotros. No hace falta escribir por WhatsApp ni Instagram.<br />
      <a href="/">ocote.es</a>
    </p>
  `;

  bindForm();
}

function readStateFromForm(form: HTMLFormElement): void {
  const fd = new FormData(form);
  state.nombre = String(fd.get("nombre") ?? "").trim();
  state.apellido = String(fd.get("apellido") ?? "").trim();
  state.pais = String(fd.get("pais") ?? "ES");
  state.prefijoOverride = String(fd.get("prefijo") ?? "").trim();
  state.telefono = String(fd.get("telefono") ?? "").trim();
  state.email = String(fd.get("email") ?? "").trim();
}

function bindForm(): void {
  const form = app.querySelector<HTMLFormElement>("#reserva-form");
  const paisSelect = app.querySelector<HTMLSelectElement>('select[name="pais"]');
  const pickBtn = app.querySelector("#pick-file");
  const fileInput = app.querySelector<HTMLInputElement>("#file-input");
  const clearBtn = app.querySelector("#clear-file");
  const uploadBox = app.querySelector("#upload-box");

  paisSelect?.addEventListener("change", () => {
    if (form) readStateFromForm(form);
    state.pais = paisSelect.value;
    if (state.pais !== "OTHER") state.prefijoOverride = "";
    renderForm();
  });

  pickBtn?.addEventListener("click", () => fileInput?.click());

  fileInput?.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (file) void handleFile(file);
  });

  clearBtn?.addEventListener("click", () => {
    state.comprobanteNombre = null;
    state.comprobanteMime = null;
    state.comprobanteData = null;
    renderForm();
  });

  uploadBox?.addEventListener("dragover", (e) => {
    e.preventDefault();
    uploadBox.classList.add("upload--active");
  });
  uploadBox?.addEventListener("dragleave", () => uploadBox.classList.remove("upload--active"));
  uploadBox?.addEventListener("drop", (e) => {
    e.preventDefault();
    uploadBox.classList.remove("upload--active");
    const file = e.dataTransfer?.files?.[0];
    if (file) void handleFile(file);
  });

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    readStateFromForm(form);
    void submit();
  });
}

async function handleFile(file: File): Promise<void> {
  errorMsg = "";
  if (!ALLOWED_TYPES.has(file.type)) {
    errorMsg = "Formato no permitido. Usa JPG, PNG, WEBP o PDF.";
    renderForm();
    return;
  }
  if (file.size > MAX_FILE_BYTES) {
    errorMsg = "El archivo supera 2,5 MB. Comprime la foto o el PDF.";
    renderForm();
    return;
  }

  try {
    const dataUrl = await fileToDataUrl(file);
    state.comprobanteNombre = file.name;
    state.comprobanteMime = file.type;
    state.comprobanteData = dataUrl;
    renderForm();
  } catch {
    errorMsg = "No se pudo leer el archivo.";
    renderForm();
  }
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function submit(): Promise<void> {
  errorMsg = "";

  const form = app.querySelector<HTMLFormElement>("#reserva-form");
  const honeypot = form ? String(new FormData(form).get("empresa") ?? "").trim() : "";
  if (honeypot) {
    done = true;
    renderForm();
    return;
  }

  if (!state.nombre || !state.apellido) {
    errorMsg = "Escribe tu nombre y apellido.";
    renderForm();
    return;
  }
  if (!state.telefono.replace(/\D/g, "") || state.telefono.replace(/\D/g, "").length < 6) {
    errorMsg = "Revisa el número de móvil.";
    renderForm();
    return;
  }
  if (!state.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email)) {
    errorMsg = "Revisa el correo electrónico.";
    renderForm();
    return;
  }

  const pais = paisActual();
  const prefijo = prefijoActual();
  if (pais.codigo === "OTHER" && prefijo.replace(/\D/g, "").length < 1) {
    errorMsg = "Indica el prefijo del país.";
    renderForm();
    return;
  }

  submitting = true;
  renderForm();

  try {
    const res = await fetch("/api/colaboracion-28/reservas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nombre: state.nombre,
        apellido: state.apellido,
        pais_codigo: pais.codigo,
        pais_nombre: pais.nombre,
        telefono_prefijo: prefijo,
        telefono: state.telefono,
        email: state.email,
        empresa: honeypot,
        comprobante_nombre: state.comprobanteNombre,
        comprobante_mime: state.comprobanteMime,
        comprobante_data: state.comprobanteData,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data as { error?: string }).error ?? "No se pudo enviar");
    }
    done = true;
  } catch (err) {
    errorMsg = err instanceof Error ? err.message : "Error de conexión";
  } finally {
    submitting = false;
    renderForm();
  }
}

renderForm();
