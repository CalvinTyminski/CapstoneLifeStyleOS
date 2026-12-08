import { useEffect, useState } from 'react'
import './AdminDashboard.css'

const API_URL = 'http://127.0.0.1:8000'

export default function AdminDashboard({ token }) {
  const [activeTab, setActiveTab] = useState('overview')
  const [goals, setGoals] = useState([])
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [goalForm, setGoalForm] = useState({
    name: '',
    type: 'FITNESS',
    start_date: new Date().toISOString().slice(0, 10),
    end_date: '',
  })

  const [editingId, setEditingId] = useState(null)
  const [itemForm, setItemForm] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
  })

  async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    })

    const data = response.status === 204
      ? null
      : await response.json().catch(() => null)

    if (!response.ok) {
      throw new Error(data?.detail || 'Something went wrong.')
    }

    return data
  }

  async function loadAdminData() {
    setLoading(true)
    setError('')

    try {
      const [goalData, itemData] = await Promise.all([
        apiRequest('/api/goals'),
        apiRequest('/api/city/admin/buildings'),
      ])

      setGoals(goalData || [])
      setItems(itemData || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAdminData()
  }, [token])

  async function createGoal(event) {
    event.preventDefault()
    setError('')
    setNotice('')

    try {
      const payload = {
        name: goalForm.name.trim(),
        type: goalForm.type,
        start_date: goalForm.start_date,
        ...(goalForm.end_date ? { end_date: goalForm.end_date } : {}),
      }

      await apiRequest('/api/goals', {
        method: 'POST',
        body: JSON.stringify(payload),
      })

      setGoalForm({
        name: '',
        type: 'FITNESS',
        start_date: new Date().toISOString().slice(0, 10),
        end_date: '',
      })

      setNotice('Global goal created successfully.')
      await loadAdminData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function toggleGoal(goal) {
    setError('')
    setNotice('')

    try {
      await apiRequest(`/api/goals/${goal.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !goal.is_active }),
      })

      setNotice('Goal status updated.')
      await loadAdminData()
    } catch (err) {
      setError(err.message)
    }
  }

  function editItem(item) {
    setEditingId(item.id)
    setItemForm({ name: item.name, description: item.description, price: String(item.price), category: item.category })
    setError('')
    setNotice('')
  }

  async function createItem(event) {
    event.preventDefault()
    if (editingId === null) return
    setError('')
    setNotice('')
    try {
      await apiRequest(`/api/city/admin/buildings/${editingId}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: itemForm.name.trim(), description: itemForm.description.trim(), price: itemForm.price }),
      })
      setEditingId(null)
      setNotice('Building updated successfully.')
      await loadAdminData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function toggleItem(item) {
    setError('')
    setNotice('')

    try {
      await apiRequest(`/api/city/admin/buildings/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !item.is_active }),
      })

      setNotice('Building availability updated.')
      await loadAdminData()
    } catch (err) {
      setError(err.message)
    }
  }

  const activeGoals = goals.filter(goal => goal.is_active).length
  const inactiveGoals = goals.length - activeGoals
  const activeItems = items.filter(item => item.is_active).length
  const inactiveItems = items.length - activeItems

  function renderOverview() {
    return (
      <>
        <div className="admin-welcome">
          <div>
            <p className="admin-eyebrow">LIFESTYLE OS / ADMINISTRATION</p>
            <h2>Admin Overview</h2>
            <p>Manage global goals and your in-game store.</p>
          </div>
          <div className="admin-overview-icon">ADMIN</div>
        </div>

        <div className="admin-stat-grid">
          <div className="admin-stat-card">
            <span className="admin-stat-label">TOTAL GOALS</span>
            <strong>{goals.length}</strong>
            <small>{activeGoals} active · {inactiveGoals} inactive</small>
          </div>

          <div className="admin-stat-card">
            <span className="admin-stat-label">CITY BUILDINGS</span>
            <strong>{items.length}</strong>
            <small>{activeItems} active · {inactiveItems} inactive</small>
          </div>

          <div className="admin-stat-card">
            <span className="admin-stat-label">ACTIVE GOALS</span>
            <strong>{activeGoals}</strong>
            <small>Available to users</small>
          </div>

          <div className="admin-stat-card">
            <span className="admin-stat-label">ACTIVE BUILDINGS</span>
            <strong>{activeItems}</strong>
            <small>Available in the store</small>
          </div>
        </div>

        <div className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <p className="admin-eyebrow">QUICK ACCESS</p>
              <h3>Administration Tools</h3>
            </div>
          </div>

          <div className="admin-quick-actions">
            <button onClick={() => setActiveTab('goals')}>
              <strong>Global Goals</strong>
              <span>Create and manage goals</span>
            </button>

            <button onClick={() => setActiveTab('store')}>
              <strong>City Store Catalog</strong>
              <span>Edit building prices and availability</span>
            </button>
          </div>
        </div>
      </>
    )
  }

  function renderGoals() {
    return (
      <>
        <div className="admin-section-heading">
          <div>
            <p className="admin-eyebrow">GOAL MANAGEMENT</p>
            <h2>Global Goals</h2>
            <p>Create goals that users can complete and earn rewards from.</p>
          </div>
        </div>

        <div className="admin-panel">
          <h3>Create a Global Goal</h3>

          <form className="admin-form" onSubmit={createGoal}>
            <label>
              Goal name
              <input
                value={goalForm.name}
                onChange={event => setGoalForm({
                  ...goalForm,
                  name: event.target.value,
                })}
                placeholder="e.g. Complete 3 workouts"
                maxLength={100}
                required
              />
            </label>

            <label>
              Goal category
              <select
                value={goalForm.type}
                onChange={event => setGoalForm({
                  ...goalForm,
                  type: event.target.value,
                })}
              >
                <option value="FITNESS">Fitness</option>
                <option value="NUTRITION">Nutrition</option>
                <option value="HABIT">Habit</option>
              </select>
            </label>

            <div className="admin-form-row">
              <label>
                Start date
                <input
                  type="date"
                  value={goalForm.start_date}
                  onChange={event => setGoalForm({
                    ...goalForm,
                    start_date: event.target.value,
                  })}
                  required
                />
              </label>

              <label>
                End date
                <input
                  type="date"
                  value={goalForm.end_date}
                  min={goalForm.start_date}
                  onChange={event => setGoalForm({
                    ...goalForm,
                    end_date: event.target.value,
                  })}
                />
              </label>
            </div>

            <button className="admin-primary-button" type="submit">
              Create Global Goal
            </button>
          </form>
        </div>

        <div className="admin-panel">
          <div className="admin-panel-heading">
            <h3>Existing Goals</h3>
            <span>{goals.length} total</span>
          </div>

          {goals.length === 0 ? (
            <p className="admin-empty">No goals have been created yet.</p>
          ) : (
            <div className="admin-list">
              {goals.map(goal => (
                <div className="admin-list-item" key={goal.id}>
                  <div className="admin-list-main">
                    <strong>{goal.name}</strong>
                    <span>
                      {goal.type} · Reward: {goal.reward_amount}
                    </span>
                    <small>
                      {goal.start_date}
                      {goal.end_date ? ` — ${goal.end_date}` : ''}
                    </small>
                  </div>

                  <div className="admin-list-actions">
                    <span className={`admin-status ${goal.is_active ? 'active' : 'inactive'}`}>
                      {goal.is_active ? 'Active' : 'Inactive'}
                    </span>
                    <button
                      className="admin-secondary-button"
                      onClick={() => toggleGoal(goal)}
                    >
                      {goal.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </>
    )
  }

  function renderStore() {
    return (
      <>
        <div className="admin-section-heading">
          <div>
            <p className="admin-eyebrow">INVENTORY MANAGEMENT</p>
            <h2>City Store Catalog</h2>
            <p>Manage the six city buildings and their availability. Upgrade prices follow the base price.</p>
          </div>
        </div>

        <div className="admin-panel">
          <h3>Edit a Building</h3>
          {editingId === null ? <p>Select Edit on a building below.</p> : (

          <form className="admin-form" onSubmit={createItem}>
            <label>
              Item name
              <input
                value={itemForm.name}
                onChange={event => setItemForm({
                  ...itemForm,
                  name: event.target.value,
                })}
                placeholder="Building name"
                maxLength={100}
                required
              />
            </label>

            <label>
              Description
              <textarea
                value={itemForm.description}
                onChange={event => setItemForm({
                  ...itemForm,
                  description: event.target.value,
                })}
                placeholder="Describe what this item does..."
                maxLength={500}
              />
            </label>

            <div className="admin-form-row">
              <label>
                Price
                <input
                  type="number"
                  min="0.01"
                  max="3333333333.33"
                  step="0.01"
                  value={itemForm.price}
                  onChange={event => setItemForm({
                    ...itemForm,
                    price: event.target.value,
                  })}
                  placeholder="100"
                  required
                />
              </label>

              <label>
                Category
                <input value={itemForm.category} readOnly />
              </label>
            </div>

            <button className="admin-primary-button" type="submit">
              Save Building
            </button>
            <button type="button" className="admin-secondary-button" onClick={() => setEditingId(null)}>Cancel</button>
          </form>
          )}
        </div>

        <div className="admin-panel">
          <div className="admin-panel-heading">
            <h3>Current Inventory</h3>
            <span>{items.length} total</span>
          </div>

          {items.length === 0 ? (
            <p className="admin-empty">No store items found.</p>
          ) : (
            <div className="admin-list">
              {items.map(item => (
                <div className="admin-list-item" key={item.id}>
                  <div className="admin-list-main">
                    <strong>{item.name}</strong>
                    <span>{item.category} · {item.price} coins</span>
                    <small>Level 2: {(Number(item.price) * 1.5).toFixed(2)} · Level 3: {(Number(item.price) * 3).toFixed(2)} coins </small>
                    <small>{item.description || 'No description provided.'}</small>
                  </div>

                  <div className="admin-list-actions">
                    <span className={`admin-status ${item.is_active ? 'active' : 'inactive'}`}>
                      {item.is_active ? 'Active' : 'Inactive'}
                    </span>
                    <button className="admin-secondary-button" onClick={() => editItem(item)}>Edit</button>
                    <button
                      className="admin-secondary-button"
                      onClick={() => toggleItem(item)}
                    >
                      {item.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </>
    )
  }

  return (
    <div className="admin-dashboard">
      <div className="admin-tabs">
        <button
          className={activeTab === 'overview' ? 'selected' : ''}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={activeTab === 'goals' ? 'selected' : ''}
          onClick={() => setActiveTab('goals')}
        >
          Global Goals
        </button>
        <button
          className={activeTab === 'store' ? 'selected' : ''}
          onClick={() => setActiveTab('store')}
        >
          City Store Catalog
        </button>
      </div>

      {error && <div className="admin-message error">{error}</div>}
      {notice && <div className="admin-message success">{notice}</div>}

      {loading ? (
        <div className="admin-loading">Loading administration data...</div>
      ) : (
        <>
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'goals' && renderGoals()}
          {activeTab === 'store' && renderStore()}
        </>
      )}
    </div>
  )
}
