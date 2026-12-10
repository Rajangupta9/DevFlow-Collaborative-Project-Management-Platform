import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getStoredToken } from '../../lib/api.js';
import TaskDetailDrawer from '../tasks/TaskDetailDrawer.jsx';
import {
  createProjectTask,
  formatProjectDate,
  getBoardColumns,
  isTaskOverdue,
} from './projectService.js';

export default function ProjectBoard({ project, onRefresh }) {
  const columns = getBoardColumns(project.tasks);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const selectedTask = project.tasks.find((task) => task.id === selectedTaskId) || null;

  async function handleCreateTask(event) {
    event.preventDefault();
    if (!title.trim() || creating) return;
    setCreating(true);
    setCreateError('');
    try {
      await createProjectTask(project.id, {
        title: title.trim(),
        description: description.trim() || null,
        priority,
        dueDate: dueDate || null,
      });
      setTitle('');
      setDescription('');
      setPriority('MEDIUM');
      setDueDate('');
      setShowCreateForm(false);
      onRefresh?.();
    } catch (reason) {
      setCreateError(reason?.message || 'Could not create task.');
    } finally {
      setCreating(false);
    }
  }

  const workspaceHref = getStoredToken() ? '/dashboard' : '/';

  return (
    <div className="project-page board-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to={workspaceHref}>Workspace</Link><span aria-hidden="true">/</span>
        <Link to={`/projects/${project.id}`}>{project.name}</Link><span aria-hidden="true">/</span>
        <span aria-current="page">Board</span>
      </nav>
      <section className="project-heading board-heading" aria-labelledby="board-title">
        <div>
          <p className="eyebrow">PROJECT BOARD</p>
          <h1 id="board-title">{project.name} board</h1>
          <p className="project-description">Track tasks as they move from planning to completion.</p>
        </div>
        <div className="project-heading-actions">
          <button
            type="button"
            className="primary"
            onClick={() => setShowCreateForm((open) => !open)}
          >
            {showCreateForm ? 'Cancel' : '+ New task'}
          </button>
          <Link className="secondary" to={`/projects/${project.id}/import`}>Import CSV</Link>
          <Link className="secondary" to={`/projects/${project.id}`}>← Project overview</Link>
        </div>
      </section>

      {showCreateForm && (
        <form className="panel create-task-form" onSubmit={handleCreateTask}>
          <h2>Add task to {project.name}</h2>
          {createError && <p className="form-error" role="alert">{createError}</p>}
          <div className="create-task-grid">
            <label>
              Title
              <input
                required
                maxLength={200}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="What needs to get done?"
              />
            </label>
            <label>
              Priority
              <select value={priority} onChange={(event) => setPriority(event.target.value)}>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </label>
            <label>
              Due date
              <input
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </label>
            <label className="create-task-description">
              Description
              <textarea
                rows={2}
                maxLength={2000}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Optional context or acceptance criteria"
              />
            </label>
          </div>
          <button type="submit" className="primary" disabled={creating}>
            {creating ? 'Creating…' : 'Create task'}
          </button>
        </form>
      )}

      {project.tasks.length === 0 && (
        <p className="empty-state board-no-tasks" role="status">No tasks have been added to this project yet.</p>
      )}
      <div className="board-columns">
        {columns.map((column) => (
          <section className="board-column" key={column.id} aria-labelledby={`column-${column.id}`}>
            <div className="board-column-heading">
              <h2 id={`column-${column.id}`}>{column.label}</h2>
              <span>{column.tasks.length}</span>
            </div>
            {column.tasks.length === 0 ? (
              <p className="empty-state board-empty">No tasks in this column.</p>
            ) : (
              <ul className="board-task-list">
                {column.tasks.map((task) => {
                  const overdue = isTaskOverdue(task);
                  return (
                    <li className="board-task-card" key={task.id}>
                      <button
                        type="button"
                        className="board-task-trigger"
                        onClick={() => setSelectedTaskId(task.id)}
                      >
                        <div className="board-task-topline">
                          <span className="task-code">{task.id.slice(0, 8).toUpperCase()}</span>
                          <span className={`priority-label priority-${(task.priority || 'unspecified').toLowerCase()}`}>
                            {task.priority || 'Unspecified'}
                          </span>
                        </div>
                        <h3>{task.title}</h3>
                        <div className="board-task-footer">
                          {task.initials && <span className="assignee-avatar" aria-hidden="true">{task.initials}</span>}
                          <span>{task.assignee || 'Unassigned'}</span>
                          {task.dueDate && (
                            <time className={overdue ? 'overdue-date' : ''} dateTime={task.dueDate}>
                              {overdue ? 'Overdue · ' : ''}{formatProjectDate(task.dueDate)}
                            </time>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ))}
      </div>

      {selectedTask && (
        <TaskDetailDrawer
          project={project}
          task={selectedTask}
          onClose={() => setSelectedTaskId(null)}
          onTaskChanged={onRefresh}
        />
      )}
    </div>
  );
}
