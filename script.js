// main task array — loaded from localStorage on start
var taskArr = [];
var activeFilter = 'all';

// kick things off
loadFromLocalStorage();
renderTasks();

// enter key support on input
document.getElementById('taskInput').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') addTask();
});


// ---- addTask ----
function addTask() {
  var inputEl = document.getElementById('taskInput');
  var txt = inputEl.value.trim();

  if (txt === '') {
    showToast('write something first!');
    return;
  }

  var newTask = {
    id: Date.now(),  // timestamp as id, simple but works
    text: txt,
    completed: false
  };

  taskArr.unshift(newTask);  // newest on top
  saveToLocalStorage();
  renderTasks();
  inputEl.value = '';
  showToast('task added!');
}


// ---- deleteTask ----
function deleteTask(taskId) {
  taskArr = taskArr.filter(function(t) {
    return t.id !== taskId;
  });
  saveToLocalStorage();
  renderTasks();
  showToast('deleted.');
}


// ---- toggleComplete ----
function toggleComplete(taskId) {
  var task = taskArr.find(function(t) { return t.id === taskId; });
  if (!task) return;

  task.completed = !task.completed;
  saveToLocalStorage();
  renderTasks();
}


// ---- editTask ----
// swaps the text div with an input field in-place
function editTask(taskId) {
  var task = taskArr.find(function(t) { return t.id === taskId; });
  if (!task || task.completed) return;

  var card = document.querySelector('[data-id="' + taskId + '"]');
  var textDiv = card.querySelector('.task-txt');
  var editBtn = card.querySelector('.edit-btn');

  var field = document.createElement('input');
  field.className = 'edit-field';
  field.value = task.text;
  textDiv.replaceWith(field);
  field.focus();

  // turn edit btn into a save btn
  editBtn.textContent = '✓';
  editBtn.classList.add('save-btn');
  editBtn.onclick = function() { saveEdit(taskId, field.value); };

  field.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') saveEdit(taskId, field.value);
    if (e.key === 'Escape') renderTasks(); // esc = cancel
  });
}


// ---- saveEdit ----
function saveEdit(taskId, newVal) {
  var cleaned = newVal.trim();
  if (!cleaned) {
    showToast('cant be empty!');
    return;
  }

  var task = taskArr.find(function(t) { return t.id === taskId; });
  if (task) {
    task.text = cleaned;
    saveToLocalStorage();
    renderTasks();
    showToast('updated!');
  }
}


// ---- saveToLocalStorage ----
function saveToLocalStorage() {
  localStorage.setItem('tf_tasks', JSON.stringify(taskArr));
}


// ---- loadFromLocalStorage ----
function loadFromLocalStorage() {
  var stored = localStorage.getItem('tf_tasks');
  if (stored) {
    taskArr = JSON.parse(stored);
  }
  // else taskArr stays as [] — nothing to load
}


// ---- clearDone ----
function clearDone() {
  var doneCount = taskArr.filter(function(t) { return t.completed; }).length;

  if (doneCount === 0) {
    showToast('nothing to clear!');
    return;
  }

  taskArr = taskArr.filter(function(t) { return !t.completed; });
  saveToLocalStorage();
  renderTasks();
  showToast('cleared ' + doneCount + ' task' + (doneCount > 1 ? 's' : '') + '!');
}


// ---- setFilter ----
function setFilter(type, btn) {
  activeFilter = type;

  var allBtns = document.querySelectorAll('.f-btn');
  allBtns.forEach(function(b) { b.classList.remove('active'); });
  btn.classList.add('active');

  renderTasks();
}


// ---- renderTasks ----
// rebuilds the whole list whenever state changes
function renderTasks() {
  var listEl = document.getElementById('taskList');

  var toShow = taskArr;
  if (activeFilter === 'pending') {
    toShow = taskArr.filter(function(t) { return !t.completed; });
  } else if (activeFilter === 'done') {
    toShow = taskArr.filter(function(t) { return t.completed; });
  }

  // update stats
  var total = taskArr.length;
  var doneCount = taskArr.filter(function(t) { return t.completed; }).length;
  var pendingCount = total - doneCount;
  var pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  document.getElementById('statTotal').textContent = total;
  document.getElementById('statDone').textContent = doneCount;
  document.getElementById('statPending').textContent = pendingCount;
  document.getElementById('progBar').style.width = pct + '%';
  document.getElementById('progLabel').textContent = pct + '% complete';

  // empty states
  if (toShow.length === 0) {
    var emptyMsg = {
      all: '<span>✨</span>no tasks yet. add something!',
      pending: '<span>🎉</span>all caught up!',
      done: '<span>💤</span>nothing completed yet.'
    };
    listEl.innerHTML = '<div class="nothing">' + emptyMsg[activeFilter] + '</div>';
    return;
  }

  // build HTML string for each task
  var html = '';
  for (var i = 0; i < toShow.length; i++) {
    var t = toShow[i];

    // only show edit button if task isnt done
    var editBtnHTML = '';
    if (!t.completed) {
      editBtnHTML = '<button class="icon-btn edit-btn" onclick="editTask(' + t.id + ')" title="edit">✎</button>';
    }

    html += '<div class="task-card ' + (t.completed ? 'done' : '') + '" data-id="' + t.id + '">';
    html += '  <div class="check-box" onclick="toggleComplete(' + t.id + ')">';
    html += '    <span class="check-icon">✓</span>';
    html += '  </div>';
    html += '  <div class="task-body">';
    html += '    <div class="task-txt">' + escHTML(t.text) + '</div>';
    html += '  </div>';
    html += '  <div class="actions">';
    html += editBtnHTML;
    html += '    <button class="icon-btn del-btn" onclick="deleteTask(' + t.id + ')" title="delete">✕</button>';
    html += '  </div>';
    html += '</div>';
  }

  listEl.innerHTML = html;
}


// escape HTML — basic XSS prevention
function escHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}


// toast popup
var toastTimeout;
function showToast(msg) {
  var toastEl = document.getElementById('toast');
  toastEl.textContent = msg;
  toastEl.classList.add('visible');

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(function() {
    toastEl.classList.remove('visible');
  }, 2000);
}
