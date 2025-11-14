// Budget Tracker - vanilla JS + localStorage + ECharts
(() => {
	const STORAGE_KEY = 'bt_entries_v1';

	// DOM refs
	const form = document.getElementById('entry-form');
	const entryId = document.getElementById('entry-id');
	const typeEl = document.getElementById('entry-type');
	const dateEl = document.getElementById('entry-date');
	const descEl = document.getElementById('entry-desc');
	const amountEl = document.getElementById('entry-amount');
	const saveBtn = document.getElementById('save-btn');
	const resetBtn = document.getElementById('reset-btn');
	const seedBtn = document.getElementById('seed-btn');

	const incomeList = document.getElementById('income-list');
	const expenseList = document.getElementById('expense-list');

	const totalIncomeEl = document.getElementById('total-income');
	const totalExpensesEl = document.getElementById('total-expenses');
	const balanceEl = document.getElementById('balance');

	// charts
	let chartIncome, chartExpense, chartCombined;

	function getEntries() {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			return raw ? JSON.parse(raw) : [];
		} catch (e) {
			console.error('Failed to read entries', e);
			return [];
		}
	}

	function saveEntries(entries) {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
	}

	function formatCurrency(v) {
		const nf = new Intl.NumberFormat(undefined, {style: 'currency', currency: 'USD'});
		return nf.format(v);
	}

	function renderTotals(entries) {
		const income = entries.filter(e => e.type === 'income').reduce((s, e) => s + Number(e.amount || 0), 0);
		const expenses = entries.filter(e => e.type === 'expense').reduce((s, e) => s + Number(e.amount || 0), 0);
		const balance = income - expenses;

		totalIncomeEl.textContent = formatCurrency(income);
		totalExpensesEl.textContent = formatCurrency(expenses);
		balanceEl.textContent = formatCurrency(balance);

		// colorize balance
		balanceEl.style.color = balance < 0 ? 'var(--danger)' : 'var(--accent)';
	}

	function clearChildren(el) {
		while (el.firstChild) el.removeChild(el.firstChild);
	}

	function renderLists(entries) {
		const incomes = entries.filter(e => e.type === 'income').sort((a,b)=>b.date.localeCompare(a.date));
		const expenses = entries.filter(e => e.type === 'expense').sort((a,b)=>b.date.localeCompare(a.date));

		clearChildren(incomeList);
		clearChildren(expenseList);

		incomes.forEach(e => incomeList.appendChild(makeEntryNode(e)));
		expenses.forEach(e => expenseList.appendChild(makeEntryNode(e)));
	}

	function makeEntryNode(e) {
		const li = document.createElement('li');

		const left = document.createElement('div');
		left.className = 'entry-left';
		const desc = document.createElement('div');
		desc.className = 'entry-desc';
		desc.textContent = e.description || (e.type === 'income' ? 'Income' : 'Expense');
		const meta = document.createElement('div');
		meta.className = 'entry-meta';
		meta.textContent = `${e.date}`;
		left.appendChild(desc);
		left.appendChild(meta);

		const right = document.createElement('div');
		right.style.display = 'flex';
		right.style.alignItems = 'center';
		right.style.gap = '10px';

		const amt = document.createElement('div');
		amt.className = `entry-amount ${e.type}`;
		amt.textContent = formatCurrency(Number(e.amount));

		const actions = document.createElement('div');
		actions.className = 'entry-actions';

		const editBtn = document.createElement('button');
		editBtn.title = 'Edit';
		editBtn.innerHTML = '✎';
		editBtn.addEventListener('click', () => startEdit(e.id));

		const delBtn = document.createElement('button');
		delBtn.title = 'Delete';
		delBtn.innerHTML = '🗑';
		delBtn.addEventListener('click', () => deleteEntry(e.id));

		actions.appendChild(editBtn);
		actions.appendChild(delBtn);

		right.appendChild(amt);
		right.appendChild(actions);

		li.appendChild(left);
		li.appendChild(right);

		return li;
	}

	function startEdit(id) {
		const entries = getEntries();
		const e = entries.find(x => x.id === id);
		if (!e) return;
		entryId.value = e.id;
		typeEl.value = e.type;
		dateEl.value = e.date;
		descEl.value = e.description || '';
		amountEl.value = e.amount;
		window.scrollTo({top:0, behavior:'smooth'});
	}

	function deleteEntry(id) {
		if (!confirm('Delete this entry?')) return;
		const entries = getEntries().filter(e => e.id !== id);
		saveEntries(entries);
		updateUI(entries);
	}

	function updateUI(entries) {
		renderTotals(entries);
		renderLists(entries);
		updateCharts(entries);
	}

	function onSubmit(ev) {
		ev.preventDefault();
		const id = entryId.value;
		const type = typeEl.value;
		const date = dateEl.value || (new Date()).toISOString().slice(0,10);
		const description = descEl.value.trim();
		const amount = parseFloat(amountEl.value || 0);
		if (!date || isNaN(amount)) {
			alert('Please provide a valid date and amount');
			return;
		}

		const entries = getEntries();
		if (id) {
			// update
			const idx = entries.findIndex(e => e.id === id);
			if (idx !== -1) {
				entries[idx] = {...entries[idx], type, date, description, amount};
			}
		} else {
			const newEntry = {id: String(Date.now()), type, date, description, amount};
			entries.push(newEntry);
		}
		saveEntries(entries);
		form.reset();
		entryId.value = '';
		updateUI(entries);
	}

	function onReset() {
		form.reset();
		entryId.value = '';
	}

	function seedDemo() {
		if (!confirm('Add demo entries?')) return;
		const now = new Date();
		const fmt = d => d.toISOString().slice(0,10);
		const entries = getEntries();
		const demo = [
			{id:String(Date.now()+1), type:'income', date:fmt(new Date(now.getTime()-24*3600*1000*30)), description:'Paycheck', amount:3000},
			{id:String(Date.now()+2), type:'expense', date:fmt(new Date(now.getTime()-24*3600*1000*28)), description:'Rent', amount:1200},
			{id:String(Date.now()+3), type:'expense', date:fmt(new Date(now.getTime()-24*3600*1000*25)), description:'Groceries', amount:220.45},
			{id:String(Date.now()+4), type:'income', date:fmt(new Date(now.getTime()-24*3600*1000*14)), description:'Freelance', amount:600},
			{id:String(Date.now()+5), type:'expense', date:fmt(new Date(now.getTime()-24*3600*1000*7)), description:'Utilities', amount:98.5},
			{id:String(Date.now()+6), type:'expense', date:fmt(new Date(now.getTime()-24*3600*1000*3)), description:'Dining', amount:46.2},
			{id:String(Date.now()+7), type:'income', date:fmt(now), description:'Bonus', amount:250}
		];
		const merged = entries.concat(demo);
		saveEntries(merged);
		updateUI(merged);
	}

	// Charts
	function initCharts() {
		const c1 = document.getElementById('chart-income');
		const c2 = document.getElementById('chart-expense');
		const c3 = document.getElementById('chart-combined');
		if (!c1 || !c2 || !c3 || !window.echarts) return;
		chartIncome = echarts.init(c1);
		chartExpense = echarts.init(c2);
		chartCombined = echarts.init(c3);
		// light default theme
		const base = {animationDuration:800, animationEasing:'cubicOut'};
		chartIncome.showLoading();
		chartExpense.showLoading();
		chartCombined.showLoading();
		window.addEventListener('resize', ()=>{chartIncome.resize();chartExpense.resize();chartCombined.resize();});
	}

	function updateCharts(entries) {
		if (!window.echarts) return;
		const byDate = {};
		entries.forEach(e => {
			const d = e.date;
			if (!byDate[d]) byDate[d] = {income:0, expense:0};
			byDate[d][e.type] += Number(e.amount || 0);
		});
		const dates = Object.keys(byDate).sort((a,b)=>new Date(a)-new Date(b));
		// If no entries, clear charts
		if (dates.length === 0) {
			[chartIncome, chartExpense, chartCombined].forEach(c => { if (c) c.clear(); });
			return;
		}

		const incomeSeries = dates.map(d => byDate[d].income);
		const expenseSeries = dates.map(d => byDate[d].expense);

		const x = dates.map(d => d);

		const incomeOption = {
			title:{text:'Income over time', left:'center', textStyle:{color:'#222',fontSize:13}},
			tooltip:{trigger:'axis'},
			xAxis:{type:'category',data:x,boundaryGap:false,axisLine:{lineStyle:{color:'#ddd'}}},
			yAxis:{type:'value',axisLine:{show:false}},
			series:[{name:'Income',type:'line',smooth:true,data:incomeSeries,areaStyle:{color:'rgba(34,34,34,0.06)'} ,lineStyle:{color:'#111'}}]
		};

		const expenseOption = {
			title:{text:'Expenses over time', left:'center', textStyle:{color:'#222',fontSize:13}},
			tooltip:{trigger:'axis'},
			xAxis:{type:'category',data:x,boundaryGap:false,axisLine:{lineStyle:{color:'#ddd'}}},
			yAxis:{type:'value',axisLine:{show:false}},
			series:[{name:'Expense',type:'line',smooth:true,data:expenseSeries,areaStyle:{color:'rgba(192,57,43,0.06)'},lineStyle:{color:'#c0392b'}}]
		};

		const combinedOption = {
			title:{text:'Income vs Expenses', left:'center', textStyle:{color:'#222',fontSize:13}},
			tooltip:{trigger:'axis'},
			legend:{data:['Income','Expenses'],top:28},
			xAxis:{type:'category',data:x,axisLine:{lineStyle:{color:'#ddd'}}},
			yAxis:{type:'value',axisLine:{show:false}},
			series:[
				{name:'Income',type:'bar',data:incomeSeries,itemStyle:{color:'#111'}},
				{name:'Expenses',type:'bar',data:expenseSeries,itemStyle:{color:'#c0392b'}}
			]
		};

		if (chartIncome) { chartIncome.hideLoading(); chartIncome.setOption(incomeOption, true); }
		if (chartExpense) { chartExpense.hideLoading(); chartExpense.setOption(expenseOption, true); }
		if (chartCombined) { chartCombined.hideLoading(); chartCombined.setOption(combinedOption, true); }
	}

	// init
	document.addEventListener('DOMContentLoaded', () => {
		initCharts();
		form.addEventListener('submit', onSubmit);
		resetBtn.addEventListener('click', onReset);
		seedBtn.addEventListener('click', seedDemo);

		const entries = getEntries();
		updateUI(entries);
	});

})();
