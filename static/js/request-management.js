document.addEventListener('DOMContentLoaded', function () {
  const modal = document.getElementById('requestStatusModal');
  const form = document.getElementById('requestStatusForm');
  if (!modal || !form) return;

  const title = document.getElementById('requestStatusModalTitle');
  const statusSelect = document.getElementById('requestStatusSelect');
  const notesInput = document.getElementById('requestAdminNotes');
  const errorBox = document.getElementById('requestStatusModalError');
  const messageBox = document.getElementById('requestUpdateMessage');

  modal.addEventListener('show.bs.modal', function (event) {
    const trigger = event.relatedTarget;
    if (!trigger) return;

    form.action = trigger.dataset.updateUrl;
    title.textContent = `Review Request: ${trigger.dataset.requestCode}`;
    statusSelect.value = trigger.dataset.requestStatus;
    notesInput.value = trigger.dataset.adminNotes || '';
    errorBox.classList.add('d-none');
    messageBox.classList.add('d-none');
  });

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    errorBox.classList.add('d-none');
    const submitButton = form.querySelector('[type="submit"]');
    submitButton.disabled = true;

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify({
          status: statusSelect.value,
          admin_notes: notesInput.value
        })
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Unable to update the request.');
      }

      const statusBadge = document.querySelector(
        `[data-request-status-for="${result.request.id}"]`
      );
      if (statusBadge) {
        const statusClasses = [
          'badge-status-pending',
          'badge-status-approved',
          'badge-status-in-progress',
          'badge-status-completed',
          'badge-status-rejected'
        ];
        statusBadge.classList.remove(...statusClasses);
        statusBadge.classList.add(`badge-status-${result.request.status.toLowerCase().replace(' ', '-')}`);
        statusBadge.textContent = result.request.status;
      }

      const notesCell = document.querySelector(
        `[data-request-notes-for="${result.request.id}"]`
      );
      if (notesCell) {
        notesCell.textContent = result.request.admin_notes || 'None';
      }

      messageBox.textContent = result.message;
      messageBox.classList.remove('d-none');
      bootstrap.Modal.getInstance(modal).hide();
    } catch (error) {
      errorBox.textContent = error.message || 'Unable to update the request. Please try again.';
      errorBox.classList.remove('d-none');
    } finally {
      submitButton.disabled = false;
    }
  });
});
