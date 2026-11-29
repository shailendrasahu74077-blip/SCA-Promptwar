/**
 * Recruitment Offer Verification & Fraud Prevention Platform
 * File Upload, Client-side Hashing & Duplicate Pre-check (upload.js)
 */

let selectedFile = null;
let computedSha256 = null;

// Compute SHA-256 hash in browser using Web Crypto API
async function computeBrowserFileHash(file) {
  const arrayBuffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  const dropzone = document.getElementById('offer-dropzone');
  const fileInput = document.getElementById('offer-file-input');
  const previewBox = document.getElementById('file-preview-box');
  const fileNameEl = document.getElementById('preview-file-name');
  const fileSizeEl = document.getElementById('preview-file-size');
  const hashDisplayEl = document.getElementById('preview-file-hash');
  const duplicateAlertBox = document.getElementById('upload-duplicate-alert');

  if (!dropzone || !fileInput) return;

  // Dropzone click triggers input
  dropzone.addEventListener('click', () => fileInput.click());

  // Drag and drop events
  ['dragenter', 'dragover'].forEach(eventName => {
    dropzone.addEventListener(eventName, e => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropzone.addEventListener(eventName, e => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
    });
  });

  dropzone.addEventListener('drop', e => {
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleSelectedFile(e.dataTransfer.files[0]);
    }
  });

  fileInput.addEventListener('change', e => {
    if (e.target.files && e.target.files.length > 0) {
      handleSelectedFile(e.target.files[0]);
    }
  });

  async function handleSelectedFile(file) {
    const validTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      showToast('Invalid format. Please upload a PDF, JPG, or PNG document.', 'danger');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast('File exceeds 10MB limit.', 'danger');
      return;
    }

    selectedFile = file;
    if (fileNameEl) fileNameEl.textContent = file.name;
    if (fileSizeEl) fileSizeEl.textContent = `${(file.size / 1024).toFixed(1)} KB`;
    if (previewBox) previewBox.style.display = 'flex';

    if (hashDisplayEl) hashDisplayEl.textContent = 'Computing cryptographic SHA-256 fingerprint...';

    try {
      computedSha256 = await computeBrowserFileHash(file);
      if (hashDisplayEl) hashDisplayEl.textContent = `SHA-256: ${computedSha256.substring(0, 32)}...`;

      // Perform instant pre-check against database
      const checkRes = await apiCall('/offers/check-duplicate', 'POST', { sha256: computedSha256 });
      if (checkRes.data && checkRes.data.analysis && checkRes.data.analysis.isExactDuplicate) {
        if (duplicateAlertBox) {
          duplicateAlertBox.style.display = 'block';
          duplicateAlertBox.innerHTML = `⚠️ <strong>Duplicate Checksum Alert:</strong> An identical document checksum was previously registered in the trust network. You may still proceed with submission, but it will be flagged for manual issuer review.`;
        }
      } else {
        if (duplicateAlertBox) duplicateAlertBox.style.display = 'none';
      }
    } catch (err) {
      console.warn('Browser hash check failed, backend will compute upon ingestion:', err);
    }
  }

  // Handle Form Submission
  const uploadForm = document.getElementById('offer-upload-form');
  if (uploadForm) {
    uploadForm.addEventListener('submit', async e => {
      e.preventDefault();

      if (!selectedFile) {
        showToast('Please select or drop an offer letter file to upload.', 'warning');
        return;
      }

      const submitBtn = uploadForm.querySelector('button[type="submit"]');
      const formData = new FormData(uploadForm);
      formData.set('file', selectedFile);

      try {
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Uploading & Analyzing Document...';
        }

        const res = await apiCall('/offers/upload', 'POST', formData, true);
        const offer = res.data.offer;
        const qrCode = res.data.qrCode;

        showToast(res.message || 'Offer letter uploaded successfully!', 'success');

        // Show Success QR Code Modal
        const successModal = document.getElementById('upload-success-modal');
        if (successModal) {
          document.getElementById('success-offer-code').textContent = offer.offer_code;
          document.getElementById('success-company-name').textContent = offer.company_name;
          document.getElementById('success-qr-img').src = qrCode || '';

          const verifyLink = `${window.location.origin}/verification/verify.html?token=${encodeURIComponent(offer.qr_code_token)}`;
          const linkEl = document.getElementById('success-verify-link');
          if (linkEl) {
            linkEl.href = verifyLink;
            linkEl.textContent = verifyLink;
          }

          successModal.classList.add('active');
        } else {
          setTimeout(() => {
            window.location.href = '/candidate/my-offers.html';
          }, 1200);
        }
      } catch (err) {
        showToast('Upload failed: ' + err.message, 'danger');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Upload & Verify Offer';
        }
      }
    });
  }
});
