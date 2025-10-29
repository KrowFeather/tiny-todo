<script setup lang="ts">
declare global {
  interface Window {
    windowControls: {
      minimize: () => void
      close: () => void
      toggleCollapse: () => void
      onCollapse: (cb: (collapsed: boolean) => void) => void
    }
  }
}
import { ref, onMounted } from 'vue'

onMounted(() => {
  loadTodos() // 加载保存的待办事项
})

// window controls (collapse/close)
const collapsed = ref(false)

function onToggleCollapse() {
  // @ts-ignore
  if (window.windowControls && typeof window.windowControls.toggleCollapse === 'function') {
    // @ts-ignore
    window.windowControls.toggleCollapse()
  }
  collapsed.value = !collapsed.value
}

function onClose() {
  // @ts-ignore
  if (window.windowControls && typeof window.windowControls.close === 'function') {
    // @ts-ignore
    window.windowControls.close()
  }
}

// Todos state and logic
const todos = ref<any[]>([])
const editingId = ref<string | null>(null)

// dialog state (used for both add and edit)
const showAdd = ref(false)
const dialogMode = ref<'add' | 'edit'>('add')
const newTaskName = ref('')

function loadTodos() {
  try {
    const data = JSON.parse(localStorage.getItem('todos') || '[]')
    todos.value = Array.isArray(data) ? data : []
  } catch (e) {
    todos.value = []
  }
}

function saveTodos() {
  try {
    localStorage.setItem('todos', JSON.stringify(todos.value))
  } catch (e) {
    console.error('Failed to save todos:', e)
  }
}

function confirmAdd() {
  const text = String(newTaskName.value || '').trim()
  if (!text) return

  if (dialogMode.value === 'add') {
    const item = { id: Date.now().toString(), text, done: false, createdAt: Date.now() }
    todos.value.unshift(item)
  } else if (dialogMode.value === 'edit' && editingId.value) {
    const idx = todos.value.findIndex((x) => x.id === editingId.value)
    if (idx >= 0) todos.value[idx].text = text
    editingId.value = null
  }

  newTaskName.value = ''
  showAdd.value = false
  saveTodos()
}

function openEdit(item: any) {
  editingId.value = item.id
  dialogMode.value = 'edit'
  newTaskName.value = item.text
  showAdd.value = true
}

function openAdd() {
  dialogMode.value = 'add'
  newTaskName.value = ''
  showAdd.value = true
}

function deleteTodo(item: any) {
  todos.value = todos.value.filter((x) => x.id !== item.id)
  saveTodos()
}

function toggleDone(item: any) {
  const idx = todos.value.findIndex((x) => x.id === item.id)
  if (idx >= 0) {
    todos.value[idx].done = !todos.value[idx].done
    saveTodos()
  }
}

onMounted(() => {
  loadTodos()
  // subscribe to collapse state changes from main process
  // @ts-ignore
  if (window.windowControls && typeof window.windowControls.onCollapse === 'function') {
    // @ts-ignore
    window.windowControls.onCollapse((val) => {
      collapsed.value = !!val
    })
  }
})
</script>

<template>
  <div class="app-container">
    <div class="titlebar">
      <div class="title">Tiny Todo</div>
      <div class="title-controls">
        <button class="control-btn" type="button" @click="onToggleCollapse" :title="collapsed ? '展开' : '折叠'">
          <svg v-if="!collapsed" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden>
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </button>
        <button class="control-btn close" type="button" @click="onClose" title="退出">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden>
            <rect x="5" y="5" width="14" height="14" rx="2"></rect>
          </svg>
        </button>
      </div>
    </div>
    <div class="content">
      <ul class="todo-list">
        <li v-for="item in todos" :key="item.id" :class="{ done: item.done }">
          <input type="checkbox" :checked="item.done" @change="toggleDone(item)" />
          <div class="todo-body">
            <div class="todo-text" @dblclick="openEdit(item)">{{ item.text }}</div>
          </div>
          <div class="todo-actions">

            <button class="btn small danger" @click="deleteTodo(item)" title="删除">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" stroke-linejoin="round" aria-hidden>
                <line x1="6" y1="6" x2="18" y2="18"></line>
                <line x1="18" y1="6" x2="6" y2="18"></line>
              </svg>
            </button>
          </div>
        </li>
      </ul>
      <!-- floating add button -->
      <div class="floating-add">
        <button class="plus-btn" @click="openAdd" title="添加任务">+</button>
      </div>

      <!-- add / edit dialog -->
      <div v-if="showAdd" class="dialog-overlay" @click.self="showAdd = false">
        <div class="dialog">
          <div class="dialog-header">
            <div class="dialog-title">{{ dialogMode === 'add' ? '新建任务' : '编辑任务' }}</div>
            <button class="dialog-close" @click="showAdd = false" aria-label="关闭">✕</button>
          </div>
          <div class="dialog-body">
            <input v-model="newTaskName" placeholder="任务名称" @keyup.enter="confirmAdd" autofocus />
          </div>
          <div class="dialog-actions">
            <button class="btn primary" @click="confirmAdd">{{ dialogMode === 'add' ? '添加' : '保存' }}</button>
            <button class="btn ccancel" @click="showAdd = false">取消</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: linear-gradient(135deg,
      rgba(236, 246, 255, 0.7) 0%,
      rgba(230, 245, 255, 0.7) 20%,
      rgba(225, 240, 255, 0.7) 40%,
      rgba(220, 238, 255, 0.7) 60%,
      rgba(208, 235, 255, 0.7) 80%,
      rgba(200, 232, 255, 0.7) 100%);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.1);
}

.titlebar {
  height: 36px;
  background: rgba(255, 255, 255, 0.5);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  padding: 0 16px;
  -webkit-app-region: drag;
  user-select: none;
  border-bottom: 1px solid rgba(200, 215, 235, 0.2);
  position: relative;
}

.titlebar::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 36px;
  background: linear-gradient(90deg,
      rgba(147, 197, 253, 0.05) 0%,
      rgba(186, 230, 253, 0.05) 50%,
      rgba(147, 197, 253, 0.05) 100%);
  pointer-events: none;
}

.title {
  position: relative;
  color: #1e40af;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.3px;
  opacity: 0.85;
  padding: 4px 0;
  background: linear-gradient(90deg, #1e40af, #3b82f6);
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  text-shadow: none;
}

.content {
  flex: 1;
  overflow: auto;
  padding: 8px;
}

.title-controls {
  margin-left: auto;
  display: flex;
  gap: 6px;
  -webkit-app-region: no-drag;
  /* 使控件可点击 */
}

.control-btn {
  background: transparent;
  border: none;
  width: 34px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #0f172a;
  /* neutral dark */
  font-size: 14px;
  cursor: pointer;
  border-radius: 6px;
  transition: background 120ms ease, color 120ms ease;
}

.control-btn:hover {
  background: rgba(15, 23, 42, 0.06);
}

.control-btn svg {
  display: block;
}

.control-btn.close {
  color: #374151;
  /* neutral gray */
}

.control-btn.close:hover {
  background: rgba(55, 65, 81, 0.06);
}

/* Todo list styles */
.todo-list {
  list-style: none;
  margin: 12px 0 80px 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.todo-list li {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.4);
  padding: 8px 10px;
  border-radius: 8px;
}

.todo-list li.done {
  opacity: 0.6;
  text-decoration: line-through;
}

.todo-body {
  flex: 1;
}

.todo-text {
  cursor: default;
}

.edit-input {
  width: 100%;
  padding: 6px;
}

.todo-actions {
  display: flex;
  gap: 6px;
}

.btn.small {
  padding: 4px 6px;
}

.btn.danger {
  color: red;
  background: white;
  border: none;
  padding: 4px 4px;
  border-radius: 4px
}

/* floating add button */
.floating-add {
  position: absolute;
  right: 16px;
  bottom: 16px;
}

.plus-btn {
  min-width: 56px;
  height: 40px;
  padding: 0 14px;
  border-radius: 10px;
  border: none;
  font-size: 16px;
  background: linear-gradient(180deg, #3b82f6, #1e40af);
  color: white;
  cursor: pointer;
  box-shadow: 0 6px 18px rgba(14, 30, 80, 0.12);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 140ms ease, box-shadow 140ms ease, opacity 140ms ease;
}

/* hover shows a subtle pressed-down feedback */
.plus-btn:hover {
  transform: translateY(1px);
  box-shadow: 0 3px 10px rgba(14, 30, 80, 0.08);
  opacity: 0.98;
}

/* active (mouse down) - deeper press */
.plus-btn:active {
  transform: translateY(3px);
  box-shadow: 0 1px 6px rgba(14, 30, 80, 0.06);
}

/* dialog */
.dialog-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(8, 15, 30, 0.25);
}

.dialog {
  background: white;
  padding: 16px;
  border-radius: 8px;
  width: 320px;
  margin: 1em;
  box-shadow: 0 8px 24px rgba(11, 20, 40, 0.2);
}

.dialog input {
  width: 90%;
  padding: 8px;
  margin: 8px 0;
}

.dialog-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}

/* dialog improvements */
.dialog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.dialog-title {
  font-weight: 600;
  color: #0f172a
}

.dialog-close {
  background: transparent;
  border: none;
  font-size: 14px;
  cursor: pointer
}

.dialog-body {
  padding: 12px 0
}

.btn.primary {
  background: #3b82f6;
  color: white;
  border: none;
  padding: 8px 12px;
  border-radius: 6px
}

.btn.ccancel {
  background: #aaa;
  color: white;
  border: none;
  padding: 8px 12px;
  border-radius: 6px
}

.btn.del {}
</style>