
import { useEffect, useState } from 'react'
import '@fontsource/press-start-2p'
import AdminDashboard from './AdminDashboard'
import building1 from './assets/city/Building1.png';
import building2 from './assets/city/Building2.png';
import building3 from './assets/city/Building3.png';
import building4 from './assets/city/Building4.png';
import building5 from './assets/city/Building5.png';
import building6 from './assets/city/Building6.png';
import building7 from './assets/city/Building7.png';
import tree1 from './assets/city/Tree1.png';
import tree2 from './assets/city/Tree2.png';
import tree3 from './assets/city/Tree3.png';
import grassTile1 from './assets/city/tiles/tile_0028.png';
import verticalRoad from './assets/city/tiles/tile_0042.png';
import horizontalRoad from './assets/city/tiles/tile_0066.png';

import roadTopLeft from './assets/city/tiles/tile_0011.png';
import roadTopRight from './assets/city/tiles/tile_0012.png';
import roadBottomLeft from './assets/city/tiles/tile_0038.png';
import roadBottomRight from './assets/city/tiles/tile_0039.png';
import pathTile from './assets/city/tiles/tile_0468.png';
import './App.css'

const cityTreeAssets = [
  tree1,
  tree2,
  tree3,
];

const API_URL = 'http://127.0.0.1:8000'

const navigation = [
  { id: 'dashboard', label: 'Dashboard'},
  { id: 'quests', label: 'Quests'},
  { id: 'wallet', label: 'Wallet'},
  { id: 'store', label: 'Store'},
  { id: 'city', label: 'My City'},
  { id: 'admin', label: 'Admin Panel'}
]

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    }
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.detail || `Request failed (${response.status})`)
  }

  return data
}

const cityBuildingAssets = {
  1: building7, // Starter House
  2: null,      // Community Park - add park sprite later
  3: building6, // City Gym
  4: building2, // Coffee Shop
  5: building5, // Public Library
};

export default function App() {
  const [loggedIn, setLoggedIn] = useState(false)
  const [authLoading, setAuthLoading] = useState(true)
  const [authMode, setAuthMode] = useState('login')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [token, setToken] = useState(
    () => localStorage.getItem('access_token')
  )
  const [user, setUser] = useState(null)
  const [coins, setCoins] = useState(0)
  const [walletLoading, setWalletLoading] = useState(false)
  const [transactions, setTransactions] = useState([])
  const [transactionsLoading, setTransactionsLoading] = useState(false)
  const [transactionError, setTransactionError] = useState('')
  const [goals, setGoals] = useState([])
  const [goalsLoading, setGoalsLoading] = useState(false)
  const [goalError, setGoalError] = useState('')
  const [goalSuccess, setGoalSuccess] = useState('')
  const [creatingGoal, setCreatingGoal] = useState(false)
  const [goalName, setGoalName] = useState('')
  const [goalType, setGoalType] = useState('FITNESS')
  const [goalStartDate, setGoalStartDate] = useState('')
  const [goalEndDate, setGoalEndDate] = useState('')

  const [activePage, setActivePage] = useState('dashboard')
  const [storeItems, setStoreItems] = useState([])
  const [storeLoading, setStoreLoading] = useState(false)
  const [storeError, setStoreError] = useState('')
  const [storeSuccess, setStoreSuccess] = useState('')
  const [purchasingItem, setPurchasingItem] = useState(null)
  const [purchaseHistory, setPurchaseHistory] = useState([])
  const [purchaseHistoryLoading, setPurchaseHistoryLoading] = useState(false)

  const [cityBuildings, setCityBuildings] = useState([])
  const [ownedCityBuildings, setOwnedCityBuildings] = useState([])
  const [cityLoading, setCityLoading] = useState(false)
  const [cityError, setCityError] = useState('')
  const [citySuccess, setCitySuccess] = useState('')
  const [purchasingBuilding, setPurchasingBuilding] = useState(null)

  const completed = goals.filter((goal) => goal.completed).length
  const progress = goals.length
    ? Math.round((completed / goals.length) * 100)
    : 0

  async function loadUserData(accessToken) {
    const headers = {
      Authorization: `Bearer ${accessToken}`
    }

    const profile = await apiRequest('/api/auth/me', { headers })

    setUser(profile)
    setLoggedIn(true)

    setWalletLoading(true)
    setTransactionsLoading(true)
    setTransactionError('')

    try {
      const [wallet, transactionData] = await Promise.all([
        apiRequest('/api/wallet', { headers }),
        apiRequest('/api/wallet/transactions', { headers })
      ])

      setCoins(Number(wallet.balance))
      setTransactions(transactionData)
    } catch (err) {
      setTransactionError(err.message)
    } finally {
      setWalletLoading(false)
      setTransactionsLoading(false)
    }
    await Promise.all([
      loadGoals(accessToken),
      loadStore(accessToken),
      loadCity(accessToken)
    ])
  }

  useEffect(() => {
    async function restoreSession() {
      const savedToken = localStorage.getItem('access_token')

      if (!savedToken) {
        setAuthLoading(false)
        return
      }

      try {
        setToken(savedToken)
        await loadUserData(savedToken)
      } catch {
        localStorage.removeItem('access_token')
        setToken(null)
        setUser(null)
        setLoggedIn(false)
      } finally {
        setAuthLoading(false)
      }
    }

    restoreSession()
  }, [])

  async function refreshTransactions() {
    try{
      const data = await apiRequest('/api/wallet/transactions', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      setTransactions(data)
    } catch (err){
      setTransactionError(err.message)
    }
  }

  async function handleAuth(event) {
    event.preventDefault()

    setError('')
    setSuccess('')

    try {
      if (authMode === 'register') {
        await apiRequest('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            username,
            email,
            password
          })
        })
      }

      const loginData = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      })

      const accessToken = loginData.access_token

      localStorage.setItem('access_token', accessToken)
      setToken(accessToken)

      await loadUserData(accessToken)

      setActivePage('dashboard')
      setSuccess('')
      setPassword('')
    } catch (err) {
      localStorage.removeItem('access_token')
      setToken(null)
      setUser(null)
      setLoggedIn(false)
      setError(err.message || 'Something went wrong. Please try again.')
    }
  }

  function handleLogout() {
    localStorage.removeItem('access_token')
    setToken(null)
    setUser(null)
    setLoggedIn(false)
    setEmail('')
    setPassword('')
    setUsername('')
    setError('')
    setSuccess('')
    setCoins(0)
    setActivePage('dashboard')
  }

  async function loadGoals(accessToken) {
    setGoalsLoading(true)
    setGoalError('')

    try {
      const data = await apiRequest('/api/goals', {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      })

      setGoals(data)
    } catch (err) {
      setGoalError(err.message)
    } finally {
      setGoalsLoading(false)
    }
  }

  async function loadStoreItems(accessToken) {
    setStoreLoading(true)
    setStoreError('')

    try{
      const data = await apiRequest('/api/store/items', {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      })
      setStoreItems(data)
    } catch (err){
      setStoreError(err.message)
    } finally {
      setStoreLoading(false)
    }
  }

  async function loadPurchaseHistory(accessToken) {
    setPurchaseHistoryLoading(true)
    
    try{
      const data = await apiRequest('/api/store/purchases', {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      })
      setPurchaseHistory(data)
    } catch (err) {
      setStoreError(err.message)
    } finally {
      setPurchaseHistoryLoading(false)
    }
  }

  async function loadStore(accessToken) {
    await Promise.all([
      loadStoreItems(accessToken),
      loadPurchaseHistory(accessToken)
    ])
  }

  async function loadCity(accessToken) {
    setCityLoading(true)
    setCityError('')

    try{
      const headers = {
        Authorization: `Bearer ${accessToken}`
      }
      const [buildings, ownedBuildings] = await Promise.all([
        apiRequest('/api/city/buildings', {headers}),
        apiRequest('/api/city/my-buildings', {headers})
      ])
      setCityBuildings(buildings)
      setOwnedCityBuildings(ownedBuildings)
    } catch (err) {
      setCityError (err.message)
    } finally {
      setCityLoading(false)
    }
  }

  async function purchaseBuilding(buildingId) {
    setCityError('')
    setCitySuccess('')
    setPurchasingBuilding(buildingId)

    try {
      const result = await apiRequest('/api/city/purchases', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Idempotency-Key': crypto.randomUUID()
        },
        body: JSON.stringify({
          building_id: buildingId
        })
      })

      setCoins(Number(result.balance))

      await Promise.all([
        loadCity(token),
        refreshTransactions()
      ])

      setCitySuccess(
        result.already_processed
          ? 'This building was already purchased.'
          : 'Building purchased! Your city has grown!'
      )
    } catch (err) {
      setCityError(err.message)
    } finally {
      setPurchasingBuilding(null)
    }
  }

  async function purchaseItem(itemId) {
    setStoreError('')
    setStoreSuccess('')
    setPurchasingItem(itemId)

    try{
      const result = await apiRequest('/api/store/purchases', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Idempotency-Key': crypto.randomUUID()
        },
        body: JSON.stringify({
          item_id: itemId
        })
      })
      setCoins(Number(result.balance))

      await Promise.all([
        loadPurchaseHistory(token),
        refreshTransactions()
      ])

      setStoreSuccess(
        result.already_completed
        ? 'This purchurchse was already completed'
        : 'Purchase successful! Enjoy your new item!'
      )
    } catch (err) {
      setStoreError(err.message)
    } finally {
      setPurchasingItem(null)
    }
  }

  async function createGoal(event) {
    event.preventDefault()

    setGoalError('')
    setGoalSuccess('')
    setCreatingGoal(true)

    const data = {
      name: goalName.trim(),
      type: goalType
    }

    if (goalStartDate) {
      data.start_date = goalStartDate
    }

    if (goalEndDate) {
      data.end_date = goalEndDate
    }

    try {
      await apiRequest('/api/goals', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(data)
      })

      await loadGoals(token)

      setGoalName('')
      setGoalStartDate('')
      setGoalEndDate('')
      setGoalSuccess('Goal created successfully!')
    } catch (err) {
      setGoalError(err.message)
    } finally {
      setCreatingGoal(false)
    }
  }

  async function completeGoal(goalId) {
    setGoalError('')
    setGoalSuccess('')

    try {
      const result = await apiRequest(
        `/api/goals/${goalId}/complete`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      setCoins(Number(result.balance))

      await Promise.all([
        loadGoals(token),
        refreshTransactions()
      ])

      setGoalSuccess(
        result.already_completed
          ? 'This goal was already completed.'
          : `Goal completed! You earned ${result.reward_amount} coins.`
      )
    } catch (err) {
      setGoalError(err.message)
    }
  }

  function renderQuests() {
    return (
      <div>
        <form className="goal-form" onSubmit={createGoal}>
          <h3>Create a new goal</h3>

          <label htmlFor="goalName">Goal name</label>
          <input
            id="goalName"
            type="text"
            placeholder="e.g. Exercise for 30 minutes"
            value={goalName}
            onChange={(e) => setGoalName(e.target.value)}
            maxLength={100}
            required
          />

          <label htmlFor="goalType">Category</label>
          <select
            id="goalType"
            value={goalType}
            onChange={(e) => setGoalType(e.target.value)}
          >
            <option value="FITNESS">Fitness - 50 coins</option>
            <option value="NUTRITION">Nutrition - 30 coins</option>
            <option value="HABIT">Habit - 20 coins</option>
          </select>

          <label htmlFor="goalStartDate">Start date (optional)</label>
          <input
            id="goalStartDate"
            type="date"
            value={goalStartDate}
            onChange={(e) => setGoalStartDate(e.target.value)}
          />

          <label htmlFor="goalEndDate">End date (optional)</label>
          <input
            id="goalEndDate"
            type="date"
            min={goalStartDate || undefined}
            value={goalEndDate}
            onChange={(e) => setGoalEndDate(e.target.value)}
          />

          <button
            className="primary-button"
            type="submit"
            disabled={creatingGoal}
          >
            {creatingGoal ? 'Creating...' : 'Create Goal'}
          </button>
        </form>

        {goalError && <p role="alert">{goalError}</p>}
        {goalSuccess && <p>{goalSuccess}</p>}

        <h3>Your Goals</h3>

        {goalsLoading ? (
          <p>Loading goals...</p>
        ) : goals.length === 0 ? (
          <p>You haven't created any goals yet.</p>
        ) : (
          <div className="quest-list">
            {goals.map((goal) => (
              <div className="quest" key={goal.id}>
                <div
                  className={`quest-check ${
                    goal.completed ? 'completed-check' : ''
                  }`}
                >
                  {goal.completed ? '✓' : '○'}
                </div>

                <div className="quest-info">
                  <strong>{goal.name}</strong>
                  <p>
                    {goal.type} · {Number(goal.reward_amount)} coins
                  </p>
                  <p>
                    {goal.start_date}
                    {goal.end_date ? ` to ${goal.end_date}` : ''}
                  </p>
                </div>

                <button
                  className="quest-button"
                  disabled={goal.completed}
                  onClick={() => completeGoal(goal.id)}
                >
                  {goal.completed ? 'Completed' : 'Complete'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }  

  function renderCity() {
    const ownedBuildingIds = new Set(
      ownedCityBuildings.map((building) => building.building_id)
    )

    return (
      <section className="city-page">
        <div className="city-heading">
          <div>
            <h2>My City</h2>
            <p>Build your world, one achievement at a time.</p>
          </div>

          <div className="city-coins">
            ◈ {coins} coins
          </div>
        </div>

        {cityError && <p className="city-error" role="alert">{cityError}</p>}
        {citySuccess && <p className="city-success">{citySuccess}</p>}

        {cityLoading ? (
          <p>Loading your city...</p>
        ) : (
          <>
            <div className="city-map">
              <div className="city-ground">
              {Array.from({ length: 12 }, (_, index) => (
                <div
                  key={index}
                  className="city-ground-tile"
                  style={{ backgroundImage: `url(${grassTile1})` }}
                />
              ))}
            </div>
            <div className="city-decoration-layer">
              {cityTreeAssets.map((tree, index) => (
                <img
                  key={index}
                  src={tree}
                  alt="City tree"
                  className={`city-map-tree city-map-tree-${index + 1}`}
                />
              ))}
            </div>
            <div className="city-road-border">
              <div className="city-road-top"></div>
              <div className="city-road-bottom"></div>
              <div className="city-road-left"></div>
              <div className="city-road-right"></div>
              <img src={roadTopLeft} className="city-road-corner top-left" alt="" />
              <img src={roadTopRight} className="city-road-corner top-right" alt="" />
              <img src={roadBottomLeft} className="city-road-corner bottom-left" alt="" />
              <img src={roadBottomRight} className="city-road-corner bottom-right" alt="" />
            </div>
              <div className="city-grid">
                {Array.from({ length: 6 }, (_, index) => {
                  const building = cityBuildings[index]
                  const owned = building
                    ? ownedBuildingIds.has(building.id)
                    : false
                  const ownership = owned
                    ? ownedCityBuildings.find(
                        (item) => item.building_id === building.id
                      )
                    : null

                  return (
                    <div className="city-plot" key={index}>
                      {building && owned ? (
                        <div className="city-building owned-building">
                          {cityBuildingAssets[building.id] ? (
                            <img
                              src={cityBuildingAssets[building.id]}
                              alt={building.name}
                              className="city-building-sprite"
                            />
                          ) : (
                            <span className="building-emoji">
                              {building.emoji}
                            </span>
                          )}

                          <strong>{building.name}</strong>
                          <span className="building-status">✓ OWNED</span>
                        </div>
                      ) : (
                        <div className="empty-plot">
                          <span className="plot-icon"></span>
                          <strong>Empty Plot</strong>
                          <span>Waiting for a building</span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              <div className="city-map-footer">
                <span>🌲 Green spaces</span>
                <span>🛣️ City roads</span>
                <span>🏠 Buildings</span>
              </div>
            </div>

            <div className="city-stats">
              <div>
                <span>🏢</span>
                <strong>{ownedCityBuildings.length}</strong>
                <p>Buildings owned</p>
              </div>

              <div>
                <span>🏗️</span>
                <strong>{Math.max(0, cityBuildings.length - ownedBuildingIds.size)}</strong>
                <p>Buildings available</p>
              </div>

              <div>
                <span>💰</span>
                <strong>{coins}</strong>
                <p>Coins remaining</p>
              </div>
            </div>

            <section className="city-store">
              <div className="section-title">
                <div>
                  <h2>🏗️ City Store</h2>
                  <p>Purchase new buildings to expand your neighborhood.</p>
                </div>
              </div>

              <div className="city-store-grid">
                {cityBuildings.map((building) => {
                  const isOwned = ownedBuildingIds.has(building.id)

                  return (
                    <div className="city-store-item" key={building.id}>
                      {cityBuildingAssets[building.id] ? (
                        <img
                          src={cityBuildingAssets[building.id]}
                          alt={building.name}
                          className="city-store-sprite"
                        />
                      ) : (
                        <span className="city-store-emoji">{building.emoji}</span>
                      )}

                      <h3>{building.name}</h3>
                      <p>{building.description}</p>

                      <strong>
                        ◈ {Number(building.price)} coins
                      </strong>

                      <button
                        className="primary-button"
                        disabled={
                          isOwned ||
                          purchasingBuilding !== null ||
                          coins < Number(building.price)
                        }
                        onClick={() => purchaseBuilding(building.id)}
                      >
                        {isOwned
                          ? 'Already Owned'
                          : purchasingBuilding === building.id
                            ? 'Building...'
                            : coins < Number(building.price)
                              ? 'Not Enough Coins'
                              : 'Purchase Building'}
                      </button>
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="city-owned">
              <h2>My Buildings</h2>

              {ownedCityBuildings.length === 0 ? (
                <p>You haven't purchased any buildings yet.</p>
              ) : (
                ownedCityBuildings.map((building) => (
                  <div className="owned-building-row" key={building.purchase_id}>
                    {cityBuildingAssets[building.building_id] ? (
                      <img
                        src={cityBuildingAssets[building.building_id]}
                        alt={building.name}
                        className="city-owned-sprite"
                      />
                    ) : (
                      <span>{building.emoji}</span>
                    )}
                    <div>
                      <strong>{building.name}</strong>
                      <p>
                        Purchased for {Number(building.amount_paid)} coins
                      </p>
                    </div>
                    <span className="building-status">OWNED</span>
                  </div>
                ))
              )}
            </section>
          </>
        )}
      </section>
    )
  }

  function renderPage() {
    switch (activePage) {
      
      case 'dashboard':
        return (
          <>
            <section className="dashboard-card dashboard-welcome">
              <span className="pixel-eyebrow">PLAYER PROFILE</span>
              <h2>
                Welcome back,
                <br />
                {user?.username || 'Player'}!
              </h2>
              <p>Ready to level up your life today?</p>
              <p className="dashboard-email">{user?.email}</p>
            </section>

            <section className="stats dashboard-stats">
              <div className="stat-card">
                <span className="stat-icon">◈</span>
                <p>Your wallet balance</p>
                <h2>{walletLoading ? '...' : coins}</h2>
                <span className="stat-caption">COINS AVAILABLE</span>
              </div>

              <div className="stat-card">
                <span className="stat-icon">✓</span>
                <p>Goals completed</p>
                <h2>{completed}/{goals.length}</h2>
                <span className="stat-caption">QUESTS FINISHED</span>
              </div>

              <div className="stat-card">
                <span className="stat-icon">★</span>
                <p>Daily progress</p>
                <h2>{progress}%</h2>
                <span className="stat-caption">YOUR PROGRESS</span>
              </div>
            </section>

            <section className="dashboard-card dashboard-transactions">
              <div className="section-title">
                <div>
                  <span className="pixel-eyebrow">ACCOUNT ACTIVITY</span>
                  <h2>Recent Transactions</h2>
                  <p>Your latest wallet activity</p>
                </div>
              </div>

              {transactionsLoading ? (
                <p>Loading transactions...</p>
              ) : transactionError ? (
                <p role="alert">{transactionError}</p>
              ) : transactions.length === 0 ? (
                <p>No wallet activity yet.</p>
              ) : (
                <div className="transaction-list">
                  {transactions.slice(0, 3).map((transaction) => (
                    <div
                      className="transaction-item"
                      key={transaction.transaction_id}
                    >
                      <div className="transaction-details">
                        <strong>{transaction.event_type}</strong>
                        <p>
                          {new Date(transaction.created_at).toLocaleString()}
                        </p>
                      </div>

                      <strong className={
                        Number(transaction.amount) >= 0
                          ? 'transaction-positive'
                          : 'transaction-negative'
                      }>
                        {Number(transaction.amount) > 0 ? '+' : ''}
                        {Number(transaction.amount).toFixed(2)} coins
                      </strong>
                    </div>
                  ))}
                </div>
              )}

              <button
                className="quest-button"
                onClick={() => setActivePage('wallet')}
              >
                View Wallet →
              </button>
            </section>

            <section className="dashboard-card dashboard-quests">
              <div className="section-title">
                <div>
                  <span className="pixel-eyebrow">DAILY OBJECTIVES</span>
                  <h2>Daily Quests</h2>
                  <p>Complete tasks and track your progress</p>
                </div>
              </div>
              {renderQuests()}
            </section>

            <section className="dashboard-card progress-card dashboard-journey">
              <span className="pixel-eyebrow">PLAYER LEVEL</span>
              <h2>Your Journey</h2>
              <p>Every completed quest moves you forward.</p>

              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <p className="progress-caption">
                {completed} of {goals.length} quests completed
              </p>
            </section>
          </>
        )

      case 'quests':
        return (
          <section className="dashboard-card">
            <div className="section-title">
              <div>
                <h2>All daily quests</h2>
                <p>Complete your daily objectives to earn rewards</p>
              </div>
              <span className="today-tag">{progress}% DONE</span>
            </div>

            {renderQuests()}

            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>

            <p className="progress-caption">
              {completed} of {goals.length} quests completed
            </p>
          </section>
        )

      case 'wallet':
        return (
          <section className="dashboard-card placeholder-card">
            <div className="placeholder-icon">◈</div>

            <h2>Your Wallet</h2>

            <p className="wallet-balance">
              {walletLoading ? 'Loading...' : `${coins} coins`}
            </p>

            <p>Your current balance from your Lifestyle OS account.</p>

            <div className="transaction-section">
              <h2>Transaction History</h2>

              {transactionsLoading ? (
                <p>Loading transactions...</p>
              ) : transactionError ? (
                <p role="alert">{transactionError}</p>
              ) : transactions.length === 0 ? (
                <p>No transactions yet. Your wallet activity will appear here.</p>
              ) : (
                <div className="transaction-list">
                  {transactions.map((transaction) => (
                    <div
                      className="transaction-item"
                      key={transaction.transaction_id}
                    >
                      <div>
                        <strong>{transaction.event_type}</strong>
                        <p>
                          {new Date(transaction.created_at).toLocaleString()}
                        </p>
                      </div>

                      <strong>
                        {Number(transaction.amount).toFixed(2)} coins
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )

      case 'store':
        return (
          <section className="dashboard-card">
            <div className="section-title">
              <div>
                <h2>Rewards Store</h2>
                <p>Spend your hard-earned coins on rewards.</p>
              </div>
            </div>

            <div className="store-balance">
              <h3>◈ {coins} coins</h3>
            </div>

            {storeError && (
              <p role="alert">{storeError}</p>
            )}

            {storeSuccess && (
              <p>{storeSuccess}</p>
            )}

            <h3>Available Items</h3>

            {storeLoading ? (
              <p>Loading store items...</p>
            ) : storeItems.length === 0 ? (
              <p>No items are currently available.</p>
            ) : (
              <div className="store-grid">
                {storeItems.map((item) => (
                  <div className="store-item" key={item.id}>
                    <div className="placeholder-icon">◇</div>

                    <h3>{item.name}</h3>

                    <p>{item.description}</p>

                    <p className="store-category">
                      {item.category}
                    </p>

                    <h3>◈ {Number(item.price)} coins</h3>

                    <button
                      className="primary-button"
                      disabled={
                        purchasingItem !== null ||
                        coins < Number(item.price)
                      }
                      onClick={() => purchaseItem(item.id)}
                    >
                      {purchasingItem === item.id
                        ? 'Purchasing...'
                        : coins < Number(item.price)
                          ? 'Not enough coins'
                          : 'Purchase'}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="transaction-section">
              <h2>Your Purchase History</h2>

              {purchaseHistoryLoading ? (
                <p>Loading purchase history...</p>
              ) : purchaseHistory.length === 0 ? (
                <p>You haven't purchased anything yet.</p>
              ) : (
                <div className="transaction-list">
                  {purchaseHistory.map((purchase) => (
                    <div
                      className="transaction-item"
                      key={purchase.purchase_id}
                    >
                      <div>
                        <strong>{purchase.item_name}</strong>
                        <p>
                          {new Date(
                            purchase.purchased_at
                          ).toLocaleString()}
                        </p>
                      </div>

                      <strong>
                        -{Number(purchase.amount_paid).toFixed(2)} coins
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )

      case 'city':
        return renderCity()

      case 'admin':
        return user?.role === 'ADMIN'
          ? <AdminDashboard token={token} />
          : null

      default:
        return null
    }
  }

  if (authLoading) {
    return (
      <main className="login-page">
        <section className="login-card">
          <h1>Lifestyle OS</h1>
          <p className="subtitle">Restoring your session...</p>
        </section>
      </main>
    )
  }

  if (!loggedIn) {
    return (
      <main className="login-page">
        <section className="login-card">
          <h1>Lifestyle OS</h1>
          <p className="subtitle">Helping you build better habits</p>

          <form onSubmit={handleAuth}>
            {authMode === 'register' && (
              <>
                <label htmlFor="username">Username</label>
                <input
                  id="username"
                  type="text"
                  placeholder="Choose a username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  minLength={3}
                  maxLength={50}
                  pattern="[A-Za-z0-9_]+"
                  required
                />
              </>
            )}

            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />

            {error && <p role="alert" className="login-note">{error}</p>}
            {success && <p className="login-note">{success}</p>}

            <button className="primary-button" type="submit">
              {authMode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p className="login-note">
            {authMode === 'login'
              ? "Don't have an account?"
              : 'Already have an account?'}
          </p>

          <button
            type="button"
            className="logout-button"
            onClick={() => {
              setAuthMode(authMode === 'login' ? 'register' : 'login')
              setError('')
              setSuccess('')
            }}
          >
            {authMode === 'login' ? 'Create an account' : 'Sign in instead'}
          </button>
        </section>
      </main>
    )
  }

  return (
    <main className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">L</div>
          <div>
            <strong>Lifestyle OS</strong>
            <p>Your life, leveled up.</p>
          </div>
        </div>

        <p className="nav-heading">MENU</p>

        <nav className="sidebar-nav">
          {navigation
            .filter((item) => item.id !== 'admin' || user?.role === 'ADMIN')
            .map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => setActivePage(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-coins">
            <div>
              <p>Your balance</p>
              <strong>{walletLoading ? 'Loading...' : `${coins} coins`}</strong>
            </div>
          </div>

          <button
            className="logout-button sidebar-logout"
            onClick={handleLogout}
          >
            Sign out
          </button>
        </div>
      </aside>

      <div className="main-content">
        <header className="dashboard-header">
          <div>
            <div className="small-brand">
              LIFESTYLE OS / {activePage.toUpperCase()}
            </div>
            <h1>
              {activePage === 'dashboard'
                ? 'Your Dashboard'
                : navigation.find((item) => item.id === activePage)?.label}
            </h1>
            <p>
              Welcome back, {user?.username || user?.email || 'User'}.
            </p>
          </div>
        </header>

        {renderPage()}
      </div>
    </main>
  )
}
