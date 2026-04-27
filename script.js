const API_URL = 'http://127.0.0.1:3000/contacts';
const contactForm = document.getElementById('contactForm');
const nameInput = document.getElementById('nameInput');
const phoneInput = document.getElementById('phoneInput');
const emailInput = document.getElementById('emailInput');
const contactsList = document.getElementById('contactsList');
const searchInput = document.getElementById('searchInput');
const statusMessage = document.getElementById('statusMessage');
const loadingIndicator = document.getElementById('loadingIndicator');
const formTitle = document.getElementById('formTitle');
const submitButton = document.getElementById('submitButton');
const cancelButton = document.getElementById('cancelButton');
const nameError = document.getElementById('nameError');
const phoneError = document.getElementById('phoneError');
const emailError = document.getElementById('emailError');
let contacts = [];
let activeId = null;

window.addEventListener('DOMContentLoaded', () => {
  loadContacts();
  contactForm.addEventListener('submit', handleSubmit);
  searchInput.addEventListener('input', handleSearch);
  cancelButton.addEventListener('click', resetForm);
});

async function loadContacts() {
  setLoading(true);
  try {
    const response = await fetch(API_URL, { mode: 'cors' });
    if (!response.ok) throw new Error(`Server error ${response.status}`);
    contacts = await response.json();
    renderContacts(contacts);
    clearStatus();
  } catch (error) {
    showStatus(`Failed to load contacts. ${error.message}`,'error');
  } finally {
    setLoading(false);
  }
}

async function saveContact(method, url, body) {
  try {
    const response = await fetch(url, {
      method,
      mode: 'cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`Server error ${response.status}`);
    return response.json();
  } catch (error) {
    throw new Error(error.message === 'Failed to fetch' ? 'Cannot connect to JSON Server. Run json-server --watch db.json' : error.message);
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  clearErrors();
  clearStatus();
  const contact = {
    name: nameInput.value.trim(),
    phone: phoneInput.value.trim(),
    email: emailInput.value.trim(),
  };
  const errors = validate(contact);
  if (Object.keys(errors).length) return showErrors(errors);

  setLoading(true);
  try {
    if (activeId === null) {
      const saved = await saveContact('POST', API_URL, contact);
      contacts.push(saved);
      showStatus('Contact added.', 'success');
    } else {
      const saved = await saveContact('PUT', `${API_URL}/${activeId}`, contact);
      contacts = contacts.map(item => item.id === activeId ? saved : item);
      showStatus('Contact updated.', 'success');
    }
    contacts.sort((a,b) => a.name.localeCompare(b.name));
    renderContacts(contacts);
    resetForm();
    contactForm.reset();
  } catch (error) {
    showStatus(`Failed to save. ${error.message}`,'error');
  } finally {
    setLoading(false);
  }
}

function renderContacts(list) {
  contactsList.innerHTML = '';
  if (!list.length) {
    contactsList.innerHTML = '<li class="contact-card"><p>No contacts found.</p></li>';
    return;
  }
  list.forEach(contact => {
    const item = document.createElement('li');
    item.className = 'contact-card';
    item.innerHTML = `
      <div class="contact-header">
        <h3 class="contact-name"></h3>
        <div class="contact-actions">
          <button class="edit-btn">Edit</button>
          <button class="delete-btn">Delete</button>
        </div>
      </div>
      <div class="contact-details">
        <span>📞</span>
        <span>✉️</span>
      </div>
    `;
    item.querySelector('.contact-name').textContent = contact.name;
    const details = item.querySelectorAll('.contact-details span');
    details[0].textContent = `📞 ${contact.phone}`;
    details[1].textContent = `✉️ ${contact.email}`;
    item.querySelector('.edit-btn').addEventListener('click', () => editContact(contact));
    item.querySelector('.delete-btn').addEventListener('click', () => deleteContact(contact.id));
    contactsList.appendChild(item);
  });
}

function handleSearch() {
  const term = searchInput.value.trim().toLowerCase();
  renderContacts(contacts.filter(contact => contact.name.toLowerCase().includes(term)));
}

function editContact(contact) {
  activeId = contact.id;
  formTitle.textContent = 'Edit contact';
  submitButton.textContent = 'Save Changes';
  cancelButton.classList.remove('hidden');
  nameInput.value = contact.name;
  phoneInput.value = contact.phone;
  emailInput.value = contact.email;
}

async function deleteContact(id) {
  if (!confirm('Delete this contact?')) return;
  setLoading(true);
  clearStatus();
  try {
    const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE', mode: 'cors' });
    if (!response.ok) throw new Error(`Server error ${response.status}`);
    contacts = contacts.filter(item => item.id !== id);
    renderContacts(contacts);
    showStatus('Contact deleted.', 'success');
    if (activeId === id) resetForm();
  } catch (error) {
    const message = error.message === 'Failed to fetch' ? 'Cannot connect to JSON Server. Run json-server --watch db.json' : error.message;
    showStatus(`Failed to delete. ${message}`,'error');
  } finally {
    setLoading(false);
  }
}

function resetForm() {
  activeId = null;
  contactForm.reset();
  formTitle.textContent = 'Add new contact';
  submitButton.textContent = 'Add Contact';
  cancelButton.classList.add('hidden');
  clearErrors();
  clearStatus();
}

function validate(contact) {
  const errors = {};
  if (!contact.name) errors.name = 'Name is required.';
  if (!/^[0-9]{10}$/.test(contact.phone)) errors.phone = 'Phone must be 10 digits.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) errors.email = 'Email is invalid.';
  return errors;
}

function showErrors(errors) {
  nameError.textContent = errors.name || '';
  phoneError.textContent = errors.phone || '';
  emailError.textContent = errors.email || '';
}

function clearErrors() {
  nameError.textContent = '';
  phoneError.textContent = '';
  emailError.textContent = '';
}

function showStatus(message, type) {
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${type}`;
}

function clearStatus() {
  statusMessage.textContent = '';
  statusMessage.className = 'status-message hidden';
}

function setLoading(on) {
  loadingIndicator.classList.toggle('hidden', !on);
  submitButton.disabled = on;
  cancelButton.disabled = on;
}
