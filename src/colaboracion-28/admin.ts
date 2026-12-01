import "./colaboracion.css";

type Estado = "nuevo" | "contactado" | "confirmado" | "cancelado";

interface Reserva {
  id: number;
  nombre: string;
  apellido: string;
  pais_codigo: string;
  pais_nombre: string;
  telefono_prefijo: string;
  telefono: string;
  email: string;
  tiene_comprobante: boolean;
  comprobante_nombre: string | null;
  comprobante_mime: string | null;
  comprobante_data?: string | null;
  estado: Estado;
  notas: string | null;
  created_at: string;
}

interface Stats {
  total: number;
  con_comprobante: number;
  nuevos: number;
  contactados: number;
  confirmados: number;
}

const app = document.getElementById("app")!;
const LOGO_URL = "/web/media/logo-dark.png";

let reservas: Reserva[] = [];
let stats: Stats = { total: 0, con_comprobante: 0, nuevos: 0, contactados: 0, confirmados: 0 };
let filtro: Estado | "todos" = "todos";
let openPreviewId: number | null = null;
let loadingPreview = false;
let loginBusy = false;

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error ?? "Error de conexion");
  }
  return data as T;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("es-ES", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function estadoLabel(e: Estado): string {
  switch (e) {
    case "nuevo":
      return "Nuevo";
    case "contactado":
      return "Contactado";
    case "confirmado":
      return "Confirmado";
    case "cancelado":
      return "Cancelado";
  }
}

function renderLogin(error = "", userValue = ""): void {
  app.innerHTML = `
    <header class="colab-brand">
      <img class="colab-brand__logo" src="${LOGO_URL}" alt="Ocote" width="52" height="52" />
      <p class="colab-brand__eyebrow">Admin</p>
      <h1 class="colab-brand__title">Colaboración 28</h1>
    </header>
    <form class="colab-login-form" id="login-form" autocomplete="on">
      <p class="colab-login__hint">Acceso privado del equipo</p>
      <label class="field">
        <span class="field__label">Usuario</span>
        <input class="input" type="text" name="user" autocomplete="username"
          required maxlength="80" value="${escapeHtml(userValue)}" placeholder="Usuario" />
      </label>
      <label class="field">
        <span class="field__label">Contraseña</span>
        <input class="input" type="password" name="password" autocomplete="current-password"
          required maxlength="200" placeholder="Contraseña" />
      </label>
      ${error ? `<p class="colab-error" role="alert">${escapeHtml(error)}</p>` : ""}
      <button type="submit" class="btn btn--primary btn--block" ${loginBusy ? "disabled" : ""}>
        ${loginBusy ? "Entrando…" : "Entrar"}
      </button>
    </form>
  `;

  app.querySelector<HTMLFormElement>("#login-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const fd = new FormData(form);
    void submitLogin(String(fd.get("user") ?? ""), String(fd.get("password") ?? ""));
  });
}

async function submitLogin(user: string, password: string): Promise<void> {
  if (!user.trim() || !password) {
    renderLogin("Escribe usuario y contraseña.", user);
    return;
  }
  loginBusy = true;
  renderLogin("", user);
  try {
    await api("/api/colaboracion-28/login", {
      method: "POST",
      body: JSON.stringify({ user: user.trim(), password }),
    });
    loginBusy = false;
    await loadApp();
  } catch (err) {
    loginBusy = false;
    renderLogin(err instanceof Error ? err.message : "Acceso denegado", user);
  }
}

async function logout(): Promise<void> {
  await api("/api/colaboracion-28/login", { method: "DELETE" });
  renderLogin();
}

async function loadApp(): Promise<void> {
  const { authenticated } = await api<{ authenticated: boolean }>("/api/colaboracion-28/session");
  if (!authenticated) {
    renderLogin();
    return;
  }
  await refresh();
  renderShell();
}

async function refresh(): Promise<void> {
  const q = filtro === "todos" ? "" : `?estado=${filtro}`;
  const data = await api<{ reservas: Reserva[]; stats: Stats }>(
    `/api/colaboracion-28/reservas${q}`,
  );
  reservas = data.reservas;
  stats = data.stats;
}

function renderShell(): void {
  const chips: { id: Estado | "todos"; label: string }[] = [
    { id: "todos", label: "Todos" },
    { id: "nuevo", label: "Nuevos" },
    { id: "contactado", label: "Contactados" },
    { id: "confirmado", label: "Confirmados" },
    { id: "cancelado", label: "Cancelados" },
  ];

  app.innerHTML = `
    <header class="admin-header">
      <div>
        <p class="admin-header__eyebrow">Ocote · privado</p>
        <h1 class="admin-header__title">Registros 28</h1>
      </div>
      <button type="button" class="btn btn--ghost btn--sm" data-action="logout">Salir</button>
    </header>

    <div class="admin-stats">
      <div class="stat"><span class="stat__n">${stats.total}</span><span class="stat__label">Total</span></div>
      <div class="stat"><span class="stat__n">${stats.nuevos}</span><span class="stat__label">Nuevos</span></div>
      <div class="stat"><span class="stat__n">${stats.con_comprobante}</span><span class="stat__label">Con anticipo</span></div>
      <div class="stat"><span class="stat__n">${stats.confirmados}</span><span class="stat__label">Confirmados</span></div>
    </div>

    <div class="admin-filters">
      ${chips
        .map(
          (c) =>
            `<button type="button" class="filter-chip${filtro === c.id ? " is-active" : ""}" data-filtro="${c.id}">${c.label}</button>`,
        )
        .join("")}
    </div>

    <main class="reserva-list">
      ${reservas.length ? reservas.map(renderReserva).join("") : `<div class="empty-state">Sin registros todavía</div>`}
    </main>
  `;

  app.querySelector('[data-action="logout"]')?.addEventListener("click", () => void logout());

  app.querySelectorAll<HTMLButtonElement>("[data-filtro]").forEach((btn) => {
    btn.addEventListener("click", () => {
      filtro = btn.dataset.filtro as Estado | "todos";
      void (async () => {
        await refresh();
        renderShell();
      })();
    });
  });

  app.querySelectorAll<HTMLButtonElement>("[data-estado]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.id);
      const estado = btn.dataset.estado as Estado;
      void updateEstado(id, estado);
    });
  });

  app.querySelectorAll<HTMLButtonElement>("[data-preview]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.preview);
      void togglePreview(id);
    });
  });
}

function renderReserva(r: Reserva): string {
  const phone = `${r.telefono_prefijo} ${r.telefono}`;
  const wa = r.telefono_prefijo.replace("+", "") + r.telefono.replace(/\D/g, "");
  const preview =
    openPreviewId === r.id && r.comprobante_data
      ? r.comprobante_mime?.startsWith("image/")
        ? `<img class="reserva__preview" src="${r.comprobante_data}" alt="Comprobante" />`
        : `<p class="reserva__meta"><a href="${r.comprobante_data}" download="${escapeHtml(r.comprobante_nombre ?? "comprobante")}">Descargar PDF</a></p>`
      : openPreviewId === r.id && loadingPreview
        ? `<p class="reserva__meta">Cargando…</p>`
        : "";

  return `
    <article class="reserva">
      <div class="reserva__top">
        <div>
          <h2 class="reserva__name">${escapeHtml(r.nombre)} ${escapeHtml(r.apellido)}</h2>
          <p class="reserva__meta">${formatDate(r.created_at)} · ${escapeHtml(r.pais_nombre)}</p>
        </div>
        <span class="badge badge--${r.estado}">${estadoLabel(r.estado)}</span>
      </div>

      <div class="reserva__contact">
        <a href="tel:${escapeHtml(r.telefono_prefijo + r.telefono.replace(/\s/g, ""))}">${escapeHtml(phone)}</a>
        <a href="mailto:${escapeHtml(r.email)}">${escapeHtml(r.email)}</a>
        <a href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp</a>
      </div>

      ${
        r.tiene_comprobante
          ? `<div class="reserva__comprobante">
              <button type="button" class="btn btn--ghost btn--sm" data-preview="${r.id}">
                ${openPreviewId === r.id ? "Ocultar comprobante" : "Ver comprobante"}
              </button>
              ${preview}
            </div>`
          : `<p class="reserva__meta">Sin comprobante</p>`
      }

      <div class="reserva__actions">
        ${r.estado !== "contactado" ? `<button type="button" class="btn btn--ghost btn--sm" data-id="${r.id}" data-estado="contactado">Marcar contactado</button>` : ""}
        ${r.estado !== "confirmado" ? `<button type="button" class="btn btn--primary btn--sm" data-id="${r.id}" data-estado="confirmado">Confirmar</button>` : ""}
        ${r.estado !== "nuevo" ? `<button type="button" class="btn btn--ghost btn--sm" data-id="${r.id}" data-estado="nuevo">Volver a nuevo</button>` : ""}
        ${r.estado !== "cancelado" ? `<button type="button" class="btn btn--ghost btn--sm" data-id="${r.id}" data-estado="cancelado">Cancelar</button>` : ""}
      </div>
    </article>
  `;
}

async function updateEstado(id: number, estado: Estado): Promise<void> {
  await api("/api/colaboracion-28/reservas", {
    method: "PATCH",
    body: JSON.stringify({ id, estado }),
  });
  await refresh();
  renderShell();
}

async function togglePreview(id: number): Promise<void> {
  if (openPreviewId === id) {
    openPreviewId = null;
    renderShell();
    return;
  }

  openPreviewId = id;
  loadingPreview = true;
  renderShell();

  try {
    const data = await api<{ reserva: Reserva }>(`/api/colaboracion-28/reservas?id=${id}`);
    const idx = reservas.findIndex((r) => r.id === id);
    if (idx >= 0) {
      reservas[idx] = { ...reservas[idx], ...data.reserva };
    }
  } catch {
    openPreviewId = null;
  } finally {
    loadingPreview = false;
    renderShell();
  }
}

void loadApp();
