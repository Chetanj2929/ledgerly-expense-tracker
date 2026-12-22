import { getDaysInMonth, getMonthKey, shiftMonthKey } from '../utils/formatters';

function buildDate(monthKey, day) {
  const maxDay = getDaysInMonth(monthKey);
  const today = new Date();
  const currentMonthKey = getMonthKey(today);
  const capDay = monthKey === currentMonthKey ? Math.min(maxDay, today.getDate()) : maxDay;
  const clamped = Math.max(1, Math.min(day, capDay));
  return `${monthKey}-${String(clamped).padStart(2, '0')}`;
}

function futureDate(monthsAhead, day = 15) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + monthsAhead, day);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const DEFAULT_SETTINGS = {
  currency: 'INR',
  theme: 'light',
  userName: 'Ledgerly User',
  email: 'demo@ledgerly.app',
};

export function createDemoTransactions() {
  const currentMonth = getMonthKey(new Date());
  const txns = [];
  let seq = 1;

  const push = (monthOffset, day, title, amount, type, category, paymentMethod, notes = '') => {
    const mKey = shiftMonthKey(currentMonth, monthOffset);
    const date = buildDate(mKey, day);
    txns.push({
      id: `txn_demo_${String(seq++).padStart(3, '0')}`,
      title,
      amount,
      type,
      category,
      date,
      paymentMethod,
      notes,
      createdAt: `${date}T10:30:00.000Z`,
    });
  };

  // Monthly templates for offset -5 (oldest) through -1 (last month)
  const monthlyProfiles = [
    {
      offset: -5,
      salary: 78000,
      freelance: { title: 'UI Design Sprint — PixelCraft', amount: 14500, day: 18 },
      rent: 21000,
      groceries: 5800,
      food: [1250, 920, 1480, 680, 1100],
      shopping: [3200, 1850],
      transport: 2900,
      bills: 4350,
      health: 1500,
      entertainment: 1499,
      education: 1299,
      travel: 0,
      extraIncome: { title: 'Cashback & Card Rewards', amount: 1240, category: 'Refund', day: 22 },
    },
    {
      offset: -4,
      salary: 78000,
      freelance: { title: 'React Dashboard Retainer', amount: 21000, day: 15 },
      rent: 21000,
      groceries: 6400,
      food: [890, 1620, 740, 1340, 960],
      shopping: [4800, 2150],
      transport: 3150,
      bills: 4620,
      health: 2200,
      entertainment: 1799,
      education: 0,
      travel: 8400,
      extraIncome: { title: 'Mutual Fund Dividend', amount: 2850, category: 'Dividends', day: 24 },
    },
    {
      offset: -3,
      salary: 82000,
      freelance: null,
      rent: 21000,
      groceries: 6150,
      food: [1120, 790, 1550, 840, 1180],
      shopping: [2950, 1400],
      transport: 2680,
      bills: 4180,
      health: 1500,
      entertainment: 1350,
      education: 3499,
      travel: 0,
      extraIncome: { title: 'Equity Profit Booking', amount: 9400, category: 'Investments', day: 19 },
    },
    {
      offset: -2,
      salary: 82000,
      freelance: { title: 'Landing Page Build — FinStack', amount: 26500, day: 12 },
      rent: 22000,
      groceries: 6750,
      food: [1450, 1180, 980, 1890, 760],
      shopping: [6900, 3250],
      transport: 3400,
      bills: 4890,
      health: 3100,
      entertainment: 1950,
      education: 1500,
      travel: 5600,
      extraIncome: { title: 'Festival Family Gift', amount: 5000, category: 'Gift', day: 26 },
    },
    {
      offset: -1,
      salary: 85000,
      freelance: { title: 'Frontend Advisory Hours', amount: 18000, day: 16 },
      rent: 22000,
      groceries: 6320,
      food: [1180, 860, 1420, 1050, 1340],
      shopping: [4250, 1980],
      transport: 2850,
      bills: 4540,
      health: 1500,
      entertainment: 1649,
      education: 2499,
      travel: 0,
      extraIncome: { title: 'Nifty 50 Index Dividend', amount: 3400, category: 'Dividends', day: 21 },
    },
  ];

  const foodTitles = ['Swiggy Dinner Order', 'Blue Tokai Coffee & Brunch', 'Zomato Weekend Treat', 'Team Lunch Bistro', 'Burger & Shake Run'];
  const shopTitles = ['Myntra Apparel Order', 'Amazon Electronics Accessory'];

  monthlyProfiles.forEach((p) => {
    push(p.offset, 1, 'Monthly Salary Deposit', p.salary, 'income', 'Salary', 'Bank Transfer', 'Direct payroll credit');
    push(p.offset, 3, 'Apartment Rent', p.rent, 'expense', 'Housing', 'Bank Transfer', '2BHK Indiranagar lease');
    push(p.offset, 5, 'Electricity & JioFiber', p.bills, 'expense', 'Bills & Utilities', 'Net Banking', 'Monthly utility bundle');
    push(p.offset, 7, 'DMart & Blinkit Groceries', Math.round(p.groceries * 0.58), 'expense', 'Groceries', 'UPI', 'Household essentials');
    push(p.offset, 17, 'BigBasket Fresh Produce', Math.round(p.groceries * 0.42), 'expense', 'Groceries', 'UPI', 'Mid-month restock');
    push(p.offset, 10, 'Fuel & Metro Pass', p.transport, 'expense', 'Transportation', 'Credit Card', 'Commute & petrol');
    push(p.offset, 14, 'Cult.fit & Pharmacy', p.health, 'expense', 'Health', 'UPI', 'Fitness subscription & meds');
    push(p.offset, 20, 'Netflix, Spotify & Movies', p.entertainment, 'expense', 'Entertainment', 'Credit Card', 'Monthly digital subscriptions');

    if (p.education > 0) {
      push(p.offset, 11, 'Technical Books & Course', p.education, 'expense', 'Education', 'Debit Card', 'Career upskilling');
    }
    if (p.travel > 0) {
      push(p.offset, 23, 'Weekend Getaway Booking', p.travel, 'expense', 'Travel', 'Credit Card', 'Flight & homestay');
    }
    if (p.freelance) {
      push(p.offset, p.freelance.day, p.freelance.title, p.freelance.amount, 'income', 'Freelance', 'Bank Transfer', 'Client invoice settled');
    }
    if (p.extraIncome) {
      push(p.offset, p.extraIncome.day, p.extraIncome.title, p.extraIncome.amount, 'income', p.extraIncome.category, 'Bank Transfer', 'Passive / bonus credit');
    }

    p.food.forEach((amt, idx) => {
      push(p.offset, 4 + idx * 5, foodTitles[idx % foodTitles.length], amt, 'expense', 'Food & Dining', idx % 2 === 0 ? 'UPI' : 'Credit Card');
    });

    p.shopping.forEach((amt, idx) => {
      push(p.offset, 8 + idx * 11, shopTitles[idx % shopTitles.length], amt, 'expense', 'Shopping', 'Credit Card');
    });
  });

  // Current month (offset 0) — rich, realistic up through today, with Shopping over budget & Food near limit!
  push(0, 1, 'Monthly Salary Deposit', 85000, 'income', 'Salary', 'Bank Transfer', 'December payroll credit');
  push(0, 2, 'Apartment Rent', 22000, 'expense', 'Housing', 'Bank Transfer', '2BHK lease payment');
  push(0, 3, 'JioFiber Broadband', 1179, 'expense', 'Bills & Utilities', 'UPI', '300 Mbps fiber plan');
  push(0, 4, 'Blue Tokai Coffee & Toast', 640, 'expense', 'Food & Dining', 'UPI', 'Morning coffee catch-up');
  push(0, 5, 'BigBasket Weekly Groceries', 3180, 'expense', 'Groceries', 'UPI', 'Fresh veggies, dairy, staples');
  push(0, 6, 'BESCOM Electricity Bill', 2480, 'expense', 'Bills & Utilities', 'Net Banking', 'Monthly power bill');
  push(0, 7, 'Uber Airport & City Rides', 1420, 'expense', 'Transportation', 'Digital Wallet', 'Client meeting commute');
  push(0, 8, 'Sony WH-1000XM5 Ear Cushions & Hub', 5850, 'expense', 'Shopping', 'Credit Card', 'Amazon workspace upgrade');
  push(0, 9, 'Zomato Friday Night Dinner', 1490, 'expense', 'Food & Dining', 'UPI', 'Italian pasta & dessert');
  push(0, 10, 'Freelance Analytics Widget', 22500, 'income', 'Freelance', 'Bank Transfer', 'Milestone 1 invoice paid');
  push(0, 11, 'Cult.fit Monthly Renewal', 1500, 'expense', 'Health', 'Debit Card', 'Gym & yoga access');
  push(0, 12, 'HPCL Petrol Refill', 1650, 'expense', 'Transportation', 'Credit Card', 'Full tank fuel');
  push(0, 13, 'Myntra Winter Jacket', 3890, 'expense', 'Shopping', 'Credit Card', 'Year-end wardrobe buy');
  push(0, 14, 'Swiggy Sunday Brunch', 1180, 'expense', 'Food & Dining', 'UPI', 'Friends hangout order');
  push(0, 15, 'Netflix & Spotify Duo', 828, 'expense', 'Entertainment', 'Credit Card', 'Auto-debit streaming');
  push(0, 15, 'Blinkit Pantry Top-Up', 2240, 'expense', 'Groceries', 'UPI', 'Snacks, coffee & oats');
  push(0, 16, 'System Design Book Bundle', 1899, 'expense', 'Education', 'Debit Card', 'Interview & portfolio prep');
  push(0, 17, 'Mutual Fund Cash Dividend', 4200, 'income', 'Dividends', 'Bank Transfer', 'Quarterly payout credited');
  push(0, 18, 'Airtel Postpaid Mobile', 707, 'expense', 'Bills & Utilities', 'UPI', 'Unlimited 5G plan');
  push(0, 19, 'Dinner at Toit Brewpub', 2450, 'expense', 'Food & Dining', 'Credit Card', 'Team celebration dinner');
  push(0, 19, 'BookMyShow IMAX Tickets', 940, 'expense', 'Entertainment', 'UPI', 'Weekend movie night');
  push(0, 20, 'Pharmacy & Vitamins', 680, 'expense', 'Health', 'Cash', 'Monthly supplements');
  push(0, 20, 'Amazon Cashback Refund', 1350, 'income', 'Refund', 'Credit Card', 'ICICI festive statement credit');
  push(0, 21, 'Swiggy Lunch Bowl', 1120, 'expense', 'Food & Dining', 'UPI', 'Monday work lunch & coffee');

  return txns.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.id < b.id ? 1 : -1));
}

export function createDemoBudgets() {
  const currentMonth = getMonthKey(new Date());
  const defaultCategories = {
    Housing: 23000,
    'Food & Dining': 7500,
    Groceries: 7500,
    Transportation: 4500,
    Shopping: 8000,
    'Bills & Utilities': 5500,
    Health: 3000,
    Entertainment: 2500,
    Education: 3500,
  };

  return {
    defaultMonthlyLimit: 68000,
    defaultCategories,
    months: {
      [currentMonth]: {
        monthlyLimit: 68000,
        categories: { ...defaultCategories },
      },
      [shiftMonthKey(currentMonth, -1)]: {
        monthlyLimit: 66000,
        categories: { ...defaultCategories, Shopping: 7500 },
      },
    },
  };
}

export function createDemoGoals() {
  return [
    {
      id: 'goal_demo_1',
      name: 'Emergency Fund',
      targetAmount: 250000,
      currentAmount: 185000,
      deadline: futureDate(6, 30),
      category: 'Emergency Fund',
      color: '#10b981',
      notes: 'Six months of essential living expenses parked in liquid FD.',
      createdAt: '2026-06-15T09:00:00.000Z',
    },
    {
      id: 'goal_demo_2',
      name: 'MacBook Pro Upgrade',
      targetAmount: 155000,
      currentAmount: 92000,
      deadline: futureDate(5, 15),
      category: 'Technology',
      color: '#4f46e5',
      notes: 'M-series 14-inch for software development & UI design work.',
      createdAt: '2026-07-01T09:00:00.000Z',
    },
    {
      id: 'goal_demo_3',
      name: 'Leh–Ladakh Road Trip',
      targetAmount: 65000,
      currentAmount: 42000,
      deadline: futureDate(4, 20),
      category: 'Travel',
      color: '#7c3aed',
      notes: 'Flights, bike rental, permits, and boutique stays with friends.',
      createdAt: '2026-08-10T09:00:00.000Z',
    },
    {
      id: 'goal_demo_4',
      name: 'Home Down Payment',
      targetAmount: 1500000,
      currentAmount: 410000,
      deadline: futureDate(30, 1),
      category: 'Home',
      color: '#0ea5e9',
      notes: 'Long-term equity + debt hybrid corpus for first apartment.',
      createdAt: '2026-03-01T09:00:00.000Z',
    },
    {
      id: 'goal_demo_5',
      name: 'Cloud & React Certifications',
      targetAmount: 25000,
      currentAmount: 25000,
      deadline: futureDate(1, 10),
      category: 'Education',
      color: '#14b8a6',
      notes: 'Exam vouchers and lab credits funded ahead of schedule.',
      createdAt: '2026-05-05T09:00:00.000Z',
    },
  ];
}

export function createDemoRecurringRules() {
  const nextMonth = shiftMonthKey(getMonthKey(new Date()), 1);
  return [
    {
      id: 'rec_demo_salary',
      title: 'Monthly Salary Deposit',
      amount: 85000,
      type: 'income',
      category: 'Salary',
      paymentMethod: 'Bank Transfer',
      frequency: 'monthly',
      startDate: `${nextMonth}-01`,
      nextDate: `${nextMonth}-01`,
      endDate: '',
      notes: 'Scheduled direct payroll deposit',
      active: true,
      lastGeneratedDate: '',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'rec_demo_rent',
      title: 'Apartment Rent',
      amount: 22000,
      type: 'expense',
      category: 'Housing',
      paymentMethod: 'Bank Transfer',
      frequency: 'monthly',
      startDate: `${nextMonth}-03`,
      nextDate: `${nextMonth}-03`,
      endDate: '',
      notes: '2BHK Indiranagar monthly lease',
      active: true,
      lastGeneratedDate: '',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'rec_demo_streaming',
      title: 'Netflix & Spotify Duo',
      amount: 828,
      type: 'expense',
      category: 'Entertainment',
      paymentMethod: 'Credit Card',
      frequency: 'monthly',
      startDate: `${nextMonth}-15`,
      nextDate: `${nextMonth}-15`,
      endDate: '',
      notes: 'Auto-debit entertainment bundle',
      active: true,
      lastGeneratedDate: '',
      createdAt: new Date().toISOString(),
    },
  ];
}
