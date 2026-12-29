
"use client";

import {
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import TodayDate from "./TodayDate";

type Task = {
  id: string | number;
  title: string;
  description: string;
  priority: "Alta" | "Média" | "Baixa";
  status: "Em andamento" | "Pendente" | "Concluída";
  dueDate: string;
};

const STORAGE_KEY = "devdesk-ai-tasks";

const initialTasks: Task[] = [
  {
    id: 1,
    title: "Desenvolver API de tarefas",
    description: "Criar endpoints utilizando Node.js e Express",
    priority: "Alta",
    status: "Em andamento",
    dueDate: "",
  },
  {
    id: 2,
    title: "Criar tela de login",
    description: "Desenvolver interface de autenticação",
    priority: "Média",
    status: "Pendente",
    dueDate: "",
  },
  {
    id: 3,
    title: "Configurar banco de dados",
    description: "Preparar estrutura do PostgreSQL",
    priority: "Alta",
    status: "Concluída",
    dueDate: "",
  },
  {
    id: 4,
    title: "Documentar projeto",
    description: "Atualizar documentação no GitHub",
    priority: "Baixa",
    status: "Pendente",
    dueDate: "",
  },
];

// Verifica se os dados recuperados possuem a estrutura esperada.
function isTask(value: unknown): value is Task {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const task = value as Record<string, unknown>;

  return (
    (typeof task.id === "number" || typeof task.id === "string") &&
    typeof task.title === "string" &&
    typeof task.description === "string" &&
    ["Alta", "Média", "Baixa"].includes(
      task.priority as string
    ) &&
    ["Em andamento", "Pendente", "Concluída"].includes(
      task.status as string
    ) &&
    typeof task.dueDate === "string"
  );
}

// Escuta alterações no armazenamento.
function subscribeToTasks(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("devdesk-ai-tasks-change", callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("devdesk-ai-tasks-change", callback);
  };
}

// Recupera os dados do localStorage.
function getTasksSnapshot(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    console.error("Erro ao acessar tarefas:", error);
    return null;
  }
}

// Snapshot utilizado durante a renderização no servidor.
function getServerTasksSnapshot() {
  return null;
}

// Converte os dados armazenados em tarefas.
function parseTasks(snapshot: string | null): Task[] {
  if (!snapshot) {
    return initialTasks;
  }

  try {
    const parsed: unknown = JSON.parse(snapshot);

    if (Array.isArray(parsed) && parsed.every(isTask)) {
      return parsed;
    }

    console.error("Os dados salvos possuem formato inválido.");
  } catch (error) {
    console.error("Erro ao interpretar tarefas:", error);
  }

  return initialTasks;
}

// Salva as tarefas e notifica os componentes.
function saveTasks(tasks: Task[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));

    window.dispatchEvent(
      new Event("devdesk-ai-tasks-change")
    );
  } catch (error) {
    console.error("Erro ao salvar tarefas:", error);
  }
}

function getPriorityClass(priority: Task["priority"]) {
  switch (priority) {
    case "Alta":
      return "priority-high";
    case "Média":
      return "priority-medium";
    case "Baixa":
      return "priority-low";
  }
}

export default function Home() {
  // Mantém as tarefas sincronizadas com o localStorage.
  const tasksSnapshot = useSyncExternalStore(
    subscribeToTasks,
    getTasksSnapshot,
    getServerTasksSnapshot
  );

  const tasks = parseTasks(tasksSnapshot);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Atualiza as tarefas no armazenamento.
  function updateTasks(
    updater: (currentTasks: Task[]) => Task[]
  ) {
    const updatedTasks = updater(tasks);
    saveTasks(updatedTasks);
  }

  // Calcula os indicadores do dashboard.
  const completedTasks = tasks.filter(
    (task) => task.status === "Concluída"
  ).length;

  const pendingTasks = tasks.filter(
    (task) => task.status === "Pendente"
  ).length;

  const inProgressTasks = tasks.filter(
    (task) => task.status === "Em andamento"
  ).length;

  function handleOpenCreate() {
    setEditingTask(null);
    setIsModalOpen(true);
  }

  function handleOpenEdit(task: Task) {
    setEditingTask(task);
    setIsModalOpen(true);
  }

  function handleCloseModal() {
    setIsModalOpen(false);
    setEditingTask(null);
  }

  function handleSaveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    const taskData = {
      title: String(formData.get("title") ?? "").trim(),
      description: String(formData.get("description") ?? "").trim(),
      priority: formData.get("priority") as Task["priority"],
      status: formData.get("status") as Task["status"],
      dueDate: String(formData.get("dueDate") || ""),
    };

    if (!taskData.title) {
      return;
    }

    if (editingTask) {
      updateTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === editingTask.id
            ? { ...task, ...taskData }
            : task
        )
      );
    } else {
      const newTask: Task = {
        id: crypto.randomUUID(),
        ...taskData,
      };

      updateTasks((currentTasks) => [
        newTask,
        ...currentTasks,
      ]);
    }

    handleCloseModal();
  }

  function handleDeleteTask(task: Task) {
    const confirmed = window.confirm(
      `Deseja realmente excluir a tarefa "${task.title}"?`
    );

    if (!confirmed) {
      return;
    }

    updateTasks((currentTasks) =>
      currentTasks.filter(
        (currentTask) => currentTask.id !== task.id
      )
    );
  }

  return (
    <main className="dashboard">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">D</div>
          <span>
            DevTask <strong>AI</strong>
          </span>
        </div>

        <p className="menu-label">MENU PRINCIPAL</p>

        <nav className="navigation">
          <a href="#" className="nav-item active">
            <span>▦</span> Dashboard
          </a>

          <a href="#" className="nav-item">
            <span>✓</span> Minhas tarefas
          </a>

          <a href="#" className="nav-item">
            <span>▤</span> Projetos
          </a>

          <a href="#" className="nav-item">
            <span>▥</span> Relatórios
          </a>
        </nav>

        <p className="menu-label">FERRAMENTAS</p>

        <nav className="navigation">
          <a href="#" className="nav-item">
            <span>✦</span> Assistente IA
          </a>

          <a href="#" className="nav-item">
            <span>⚙</span> Configurações
          </a>
        </nav>

        <div className="sidebar-user">
          <div className="avatar">BC</div>

          <div>
            <strong>Bruno Cavalli</strong>
            <small>Administrador</small>
          </div>
        </div>
      </aside>

      <section className="main-content">
        <header className="topbar">
          <div>
            <p className="breadcrumb">Workspace / Dashboard</p>
            <h1>Visão geral</h1>
          </div>

          <div className="topbar-actions">
            <TodayDate />

            <button
              className="notification-button"
              aria-label="Notificações"
            >
              ♧
            </button>
          </div>
        </header>

        <section className="welcome">
          <div>
            <h2>Olá, Bruno! 👋</h2>
            <p>
              Veja o resumo das suas atividades e acompanhe seu progresso.
            </p>
          </div>

          <button
            className="primary-button"
            onClick={handleOpenCreate}
          >
            + Nova tarefa
          </button>
        </section>

        <section className="stats-grid">
          <article className="stat-card">
            <div className="stat-header">
              <span>Total de tarefas</span>
              <span className="stat-icon purple">▦</span>
            </div>

            <strong className="stat-number">{tasks.length}</strong>
            <small>Tarefas cadastradas</small>
          </article>

          <article className="stat-card">
            <div className="stat-header">
              <span>Em andamento</span>
              <span className="stat-icon blue">◷</span>
            </div>

            <strong className="stat-number">{inProgressTasks}</strong>
            <small>Tarefas em execução</small>
          </article>

          <article className="stat-card">
            <div className="stat-header">
              <span>Pendentes</span>
              <span className="stat-icon orange">◴</span>
            </div>

            <strong className="stat-number">{pendingTasks}</strong>
            <small>Aguardando execução</small>
          </article>

          <article className="stat-card">
            <div className="stat-header">
              <span>Concluídas</span>
              <span className="stat-icon green">✓</span>
            </div>

            <strong className="stat-number">{completedTasks}</strong>
            <small>Tarefas finalizadas</small>
          </article>
        </section>

        <section className="tasks-section">
          <div className="section-header">
            <div>
              <h2>Tarefas recentes</h2>
              <p>
                Acompanhe as atividades do seu workspace.
              </p>
            </div>

            <button
              className="secondary-button"
              onClick={handleOpenCreate}
            >
              Nova tarefa
            </button>
          </div>

          <div className="task-list">
            {tasks.map((task) => (
              <article className="task-row" key={task.id}>
                <div className="task-check">
                  {task.status === "Concluída" ? "✓" : ""}
                </div>

                <div className="task-information">
                  <strong>{task.title}</strong>
                  <small>{task.description}</small>
                </div>

                <span
                  className={`priority ${getPriorityClass(task.priority)}`}
                >
                  {task.priority}
                </span>

                <span className="task-status">
                  {task.status}
                </span>

                <div className="task-actions">
                  <button
                    type="button"
                    className="task-action edit-button"
                    onClick={() => handleOpenEdit(task)}
                    aria-label={`Editar ${task.title}`}
                    title="Editar tarefa"
                  >
                    ✎
                  </button>

                  <button
                    type="button"
                    className="task-action delete-button"
                    onClick={() => handleDeleteTask(task)}
                    aria-label={`Excluir ${task.title}`}
                    title="Excluir tarefa"
                  >
                    ×
                  </button>
                </div>
              </article>
            ))}

            {tasks.length === 0 && (
              <p className="empty-tasks">
                Nenhuma tarefa cadastrada. Clique em
                &quot;Nova tarefa&quot; para começar.
              </p>
            )}
          </div>
        </section>

        <footer className="footer">
          DevTask AI © 2026 — Gerenciamento inteligente de tarefas.
        </footer>
      </section>

      {isModalOpen && (
        <div className="modal-overlay">
          <section
            className="task-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="modal-header">
              <div>
                <h2 id="modal-title">
                  {editingTask ? "Editar tarefa" : "Nova tarefa"}
                </h2>

                <p>
                  {editingTask
                    ? "Atualize as informações desta atividade."
                    : "Preencha os dados para cadastrar uma atividade."}
                </p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={handleCloseModal}
                aria-label="Fechar"
              >
                ×
              </button>
            </div>

            <form
              key={editingTask?.id ?? "new"}
              onSubmit={handleSaveTask}
            >
              <div className="form-group">
                <label htmlFor="title">
                  Título da tarefa *
                </label>

                <input
                  id="title"
                  name="title"
                  type="text"
                  placeholder="Ex.: Desenvolver tela de cadastro"
                  defaultValue={editingTask?.title ?? ""}
                  required
                  maxLength={100}
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label htmlFor="description">
                  Descrição
                </label>

                <textarea
                  id="description"
                  name="description"
                  placeholder="Descreva os detalhes da tarefa..."
                  defaultValue={editingTask?.description ?? ""}
                  rows={3}
                  maxLength={500}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="priority">
                    Prioridade
                  </label>

                  <select
                    id="priority"
                    name="priority"
                    defaultValue={editingTask?.priority ?? "Média"}
                  >
                    <option value="Baixa">Baixa</option>
                    <option value="Média">Média</option>
                    <option value="Alta">Alta</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="status">
                    Status
                  </label>

                  <select
                    id="status"
                    name="status"
                    defaultValue={editingTask?.status ?? "Pendente"}
                  >
                    <option value="Pendente">Pendente</option>
                    <option value="Em andamento">Em andamento</option>
                    <option value="Concluída">Concluída</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="dueDate">
                  Prazo
                </label>

                <input
                  id="dueDate"
                  name="dueDate"
                  type="date"
                  defaultValue={editingTask?.dueDate ?? ""}
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={handleCloseModal}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="primary-button"
                >
                  {editingTask
                    ? "Salvar alterações"
                    : "Salvar tarefa"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
