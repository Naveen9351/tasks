import React, { useState, useEffect } from 'react';
import { FiPlus, FiLogOut, FiSearch, FiTrash2 } from 'react-icons/fi';
import { io } from 'socket.io-client';
import styles from './Dashboard.module.css';

const API_URL = 'https://task-be-5o1i.onrender.com/api';
let socket;

const STATUS_OPTIONS = [
  { value: 'not-started', label: 'Not Started', color: '#ef5350' },
  { value: 'in-progress', label: 'In Progress', color: '#ff9800' },
  { value: 'pending', label: 'Pending', color: '#ff5722' },
  { value: 'done', label: 'Done', color: '#4caf50' },
];

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low', color: '#2196f3' },
  { value: 'medium', label: 'Medium', color: '#ffeb3b', text: '#000' },
  { value: 'high', label: 'High', color: '#f44336' },
];

export default function Dashboard({ user: initialUser, setUser }) {
  const [user, setUserState] = useState(initialUser);
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterSearch, setFilterSearch] = useState('');
  const [filterAssignee, setFilterAssignee] = useState('');
  const [filterTeam, setFilterTeam] = useState('');
  const [filterStatusTab, setFilterStatusTab] = useState(0);
  const [showDone, setShowDone] = useState(false);
  const [open, setOpen] = useState(false);

  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    assignee: '',
    status: 'not-started',
    priority: 'medium',
    dueDate: '',
  });

  const isManager = user?.role === 'manager';

  const safeUserDisplay = (userObj) => {
    if (!userObj || !userObj.name) return { name: 'Unassigned', initial: '?' };
    return { name: userObj.name, initial: userObj.name.charAt(0).toUpperCase() };
  };

  const getUser = (assignee) => {
    if (!assignee) return null;
    if (typeof assignee === 'object' && assignee.name) return assignee;
    if (typeof assignee === 'string') return users.find(u => u._id === assignee);
    return null;
  };

  const getStatusConfig = (s) => STATUS_OPTIONS.find(o => o.value === s) || STATUS_OPTIONS[0];
  const getPriorityConfig = (p) => PRIORITY_OPTIONS.find(o => o.value === p) || PRIORITY_OPTIONS[1];
  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—';
  const canEdit = (t) => isManager || (t.assignee && String(t.assignee._id || t.assignee) === String(user?.id));

  useEffect(() => {
    socket = io('https://task-be-5o1i.onrender.com', {
      transports: ['websocket'],
      auth: { token: localStorage.getItem('token') }
    });
    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchTasks(), fetchUsers()]);
      setLoading(false);
    };

    loadData();

    socket.on('taskCreated', (task) => setTasks(prev => [task, ...prev]));
    socket.on('taskUpdated', (task) => setTasks(prev => prev.map(t => t._id === task._id ? task : t)));
    socket.on('taskDeleted', (id) => setTasks(prev => prev.filter(t => t._id !== id)));

    return () => {
      socket.off('taskCreated');
      socket.off('taskUpdated');
      socket.off('taskDeleted');
    };
  }, [user?.id]);

  const fetchTasks = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/tasks`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setTasks(await res.json());
      else handleAuthError();
    } catch (err) { console.error(err); }
  };

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/users`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setUsers(await res.json());
    } catch (err) { console.error(err); }
  };

  const handleAuthError = () => {
    localStorage.clear();
    setUser(null);
    window.location.reload();
  };

  const handleCreate = async () => {
    if (!newTask.title.trim()) return alert('Title is required');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...newTask, createdBy: user.id }),
      });
      if (!res.ok) throw new Error();
      setOpen(false);
      setNewTask({ title: '', description: '', assignee: '', status: 'not-started', priority: 'medium', dueDate: '' });
    } catch (err) {
      alert('Failed to create task');
    }
  };

  const updateTask = async (taskId, updates) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`${API_URL}/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(updates),
      });
    } catch (err) { console.error(err); }
  };

  const deleteTask = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      const token = localStorage.getItem('token');
      await fetch(`${API_URL}/tasks/${taskId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    } catch (err) { alert('Delete failed'); }
  };

  const filteredTasks = tasks.filter(task => {
    const search = filterSearch.toLowerCase();
    const matchesSearch = !search || task.title?.toLowerCase().includes(search) || task.description?.toLowerCase().includes(search);
    const matchesAssignee = !filterAssignee || (task.assignee?._id || task.assignee) === filterAssignee;
    const assigneeUser = getUser(task.assignee);
    const matchesTeam = !filterTeam || assigneeUser?.team === filterTeam;
    let matchesStatus = true;
    if (filterStatusTab > 0) {
      matchesStatus = task.status === STATUS_OPTIONS[filterStatusTab - 1].value;
    } else if (!showDone) {
      matchesStatus = task.status !== 'done';
    }
    return matchesSearch && matchesAssignee && matchesTeam && matchesStatus;
  });

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading your tasks...</p>
      </div>
    );
  }

  return (
   <div className={styles.container}>
      {/* Header */}
      <div className={styles.appBar}>
        <h1 className={styles.headerTitle}>TaskFlow</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <span className={styles.userInfo}>
            Welcome, <strong>{user?.name || 'User'}</strong> ({user?.team || 'member'})
          </span>
          <div className={styles.headerActions}>
            <button
              className={`${styles.btn} ${styles.btnPrimary}`}
              onClick={() => {
                setNewTask({
                  title: '',
                  description: '',
                  assignee: isManager ? '' : user.id,
                  status: 'not-started',
                  priority: 'medium',
                  dueDate: '',
                });
                setOpen(true);
              }}
            >
              <FiPlus /> New Task
            </button>
            <button
              className={`${styles.btn} ${styles.btnSecondary}`}
              onClick={() => {
                localStorage.clear();
                socket.disconnect();
                window.location.reload();
              }}
            >
              <FiLogOut /> Logout
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className={styles.tabs}>
        {['All Tasks', ...STATUS_OPTIONS.map(s => s.label)].map((label, i) => (
          <div
            key={i}
            className={`${styles.tab} ${filterStatusTab === i ? styles.active : ''}`}
            onClick={() => setFilterStatusTab(i)}
          >
            {label}
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className={styles.filters}>
        <div className={styles.searchWrapper}>
          <FiSearch className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search tasks..."
            value={filterSearch}
            onChange={e => setFilterSearch(e.target.value)}
            className={styles.input}
          />
        </div>

        <select className={styles.select} value={filterAssignee} onChange={e => setFilterAssignee(e.target.value)}>
          <option value="">All Assignees</option>
          {users.map(u => {
            const { name } = safeUserDisplay(u);
            return <option key={u._id} value={u._id}>{name}</option>;
          })}
        </select>

        {isManager && (
          <select className={styles.select} value={filterTeam} onChange={e => setFilterTeam(e.target.value)}>
            <option value="">All Teams</option>
            {[...new Set(users.map(u => u.team).filter(Boolean))].map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        )}

        {filterStatusTab === 0 && (
          <label className={styles.checkbox}>
            <input type="checkbox" checked={showDone} onChange={e => setShowDone(e.target.checked)} />
            <span>Show Completed</span>
          </label>
        )}
      </div>

      {/* Table */}
      <table className={styles.table}>
        <thead>
          <tr>
            {['Title', 'Description', 'Assignee', 'Team', 'Status', 'Priority', 'Due', 'Created', 'Actions'].map(h => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filteredTasks.length === 0 ? (
            <tr>
              <td colSpan={9} className={styles.emptyState}>
                {tasks.length === 0 ? 'No tasks yet. Create your first one!' : 'No tasks match your filters'}
              </td>
            </tr>
          ) : (
            filteredTasks.map(task => {
              const assigneeUser = getUser(task.assignee);
              const { name: assigneeName } = safeUserDisplay(assigneeUser);
              const status = getStatusConfig(task.status);
              const priority = getPriorityConfig(task.priority);

              return (
                <tr key={task._id}>
                  <td>
                    <input
                      type="text"
                      defaultValue={task.title}
                      disabled={!canEdit(task)}
                      onBlur={e => canEdit(task) && updateTask(task._id, { title: e.target.value })}
                      style={{ border: 'none', background: 'transparent', width: '100%', fontWeight: 600 }}
                    />
                  </td>
                  <td>
                    <textarea
                      defaultValue={task.description || ''}
                      disabled={!canEdit(task)}
                      onBlur={e => canEdit(task) && updateTask(task._id, { description: e.target.value })}
                      style={{ border: 'none', background: 'transparent', width: '100%', resize: 'vertical' }}
                    />
                  </td>
                  <td>
                    <select
                      value={(task.assignee?._id || task.assignee) || ''}
                      disabled={!canEdit(task)}
                      onChange={e => updateTask(task._id, { assignee: e.target.value || null })}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ddd' }}
                    >
                      <option value="">Unassigned</option>
                      {users.map(u => {
                        const { name } = safeUserDisplay(u);
                        return <option key={u._id} value={u._id}>{name}</option>;
                      })}
                    </select>
                  </td>
                  <td>
                    <span className={styles.chip}>{assigneeUser?.team || '—'}</span>
                  </td>
                  <td>
                    <select
                      value={task.status}
                      disabled={!canEdit(task)}
                      onChange={e => updateTask(task._id, { status: e.target.value })}
                      style={{ padding: '6px 12px', borderRadius: '20px', border: 'none', color: 'white', background: status.color }}
                    >
                      {STATUS_OPTIONS.map(o => (
                        <option key={o.value} value={o.value} style={{ background: 'white', color: '#000' }}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select
                      value={task.priority}
                      disabled={!canEdit(task)}
                      onChange={e => updateTask(task._id, { priority: e.target.value })}
                      style={{ padding: '6px 12px', borderRadius: '20px', border: 'none', color: priority.text || 'white', background: priority.color }}
                    >
                      {PRIORITY_OPTIONS.map(o => (
                        <option key={o.value} value={o.value} style={{ background: 'white', color: '#000' }}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      type="date"
                      defaultValue={task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : ''}
                      disabled={!canEdit(task)}
                      onChange={e => updateTask(task._id, { dueDate: e.target.value || null })}
                      style={{ border: 'none', background: 'transparent' }}
                    />
                  </td>
                  <td>{formatDate(task.createdAt)}</td>
                  <td>
                    {canEdit(task) && (
                      <button className={styles.deleteBtn} onClick={() => deleteTask(task._id)}>
                        <FiTrash2 />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {/* Create Dialog */}
      {open && (
        <div className={styles.dialogOverlay} onClick={() => setOpen(false)}>
          <div className={styles.dialog} onClick={e => e.stopPropagation()}>
            <h2>Create New Task</h2>
            <label>Title</label>
            <input
              type="text"
              value={newTask.title}
              onChange={e => setNewTask({ ...newTask, title: e.target.value })}
            />

            <label>Description</label>
            <textarea
              value={newTask.description}
              onChange={e => setNewTask({ ...newTask, description: e.target.value })}
            />

            <label>Assignee</label>
            <select
              value={newTask.assignee}
              disabled={!isManager}
              onChange={e => setNewTask({ ...newTask, assignee: e.target.value })}
            >
              <option value="">Unassigned</option>
              {users.map(u => (
                <option key={u._id} value={u._id}>
                  {u.name} {u.team && `(${u.team})`}
                </option>
              ))}
            </select>

            <label>Status</label>
            <select value={newTask.status} onChange={e => setNewTask({ ...newTask, status: e.target.value })}>
              {STATUS_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>

            <label>Priority</label>
            <select value={newTask.priority} onChange={e => setNewTask({ ...newTask, priority: e.target.value })}>
              {PRIORITY_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>

            <label>Due Date</label>
            <input
              type="date"
              value={newTask.dueDate}
              onChange={e => setNewTask({ ...newTask, dueDate: e.target.value })}
            />

            <div className={styles.dialogActions}>
              <button className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={handleCreate}>
                Create Task
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}