document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('ftp-form');
    const btnUpload = document.getElementById('btn-upload');
    const btnFetch = document.getElementById('btn-fetch');
    const loader = document.getElementById('loader');
    const errorMessage = document.getElementById('error-message');
    const gallery = document.getElementById('image-gallery');
    const emptyState = document.getElementById('empty-state');
    
    // File Input Visual Enhancements
    const fileInput = document.getElementById('images');
    const fileCountText = document.getElementById('file-count');
    
    fileInput.addEventListener('change', (e) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            fileCountText.textContent = `${files.length} image(s) selected`;
            fileCountText.style.color = 'var(--neon-accent)';
        } else {
            fileCountText.textContent = 'Drag & drop or click to browse';
            fileCountText.style.color = 'var(--text-muted)';
        }
    });

    function showLoading() {
        loader.style.display = 'flex';
        errorMessage.style.display = 'none';
        errorMessage.textContent = '';
        emptyState.style.display = 'none';
        gallery.innerHTML = '';
        btnUpload.disabled = true;
        btnFetch.disabled = true;
    }

    function hideLoading() {
        loader.style.display = 'none';
        btnUpload.disabled = false;
        btnFetch.disabled = false;
    }

    function showError(msg) {
        errorMessage.textContent = msg;
        errorMessage.style.display = 'block';
        if (gallery.innerHTML === '') emptyState.style.display = 'flex';
    }

    function renderImages(urls) {
        if (!urls || urls.length === 0) {
            emptyState.style.display = 'flex';
            emptyState.querySelector('p').textContent = 'Directory is empty.';
            return;
        }

        urls.forEach((url, i) => {
            const card = document.createElement('div');
            card.className = 'image-card';
            // Stagger animation delays for a cascading luxury effect
            card.style.animationDelay = `${i * 0.1}s`;
            
            const fileName = url.split('/').pop() || url;
            
            // Delete file button
            const itemDeleteBtn = document.createElement('button');
            itemDeleteBtn.className = 'delete-item-btn';
            itemDeleteBtn.innerHTML = '×';
            itemDeleteBtn.title = 'Delete File';
            itemDeleteBtn.onclick = () => deleteFile(fileName, card);
            
            const img = document.createElement('img');
            img.src = url;
            img.loading = 'lazy';
            img.alt = 'Uploaded Asset';
            // Handle image load error to show generic icon or text if it's not a valid image
            img.onerror = () => { img.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="%231a2035"/><text x="50" y="50" font-family="Inter" font-weight="600" font-size="14" text-anchor="middle" alignment-baseline="middle" fill="%238e9bb0">FILE</text></svg>'; };
            
            const infoDiv = document.createElement('div');
            infoDiv.className = 'card-info';
            
            const link = document.createElement('a');
            link.href = url;
            link.target = '_blank';
            // Extract just the filename for cleaner display
            link.textContent = fileName;

            infoDiv.appendChild(link);
            card.appendChild(itemDeleteBtn);
            card.appendChild(img);
            card.appendChild(infoDiv);
            gallery.appendChild(card);
        });
    }

    // Function to delete single file
    async function deleteFile(fileName, cardElement) {
        const host = document.getElementById('host').value;
        const port = document.getElementById('port').value;
        const user = document.getElementById('user').value;
        const password = document.getElementById('password').value;
        const folder = document.getElementById('folder').value;

        if (!host || !user || !password) {
            alert('Please fill in Connection credentials.');
            return;
        }

        if (!confirm(`Permanently delete "${fileName}"?`)) return;

        // Set card to loading state visually
        cardElement.style.opacity = '0.5';
        cardElement.style.pointerEvents = 'none';

        try {
            const payload = { host, port, user, password, folder, fileName };
            const response = await fetch('/api/delete-file', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'Failed to delete file');

            // Animate card removal
            cardElement.style.transition = 'all 0.3s ease';
            cardElement.style.transform = 'scale(0.8)';
            cardElement.style.opacity = '0';
            setTimeout(() => {
                cardElement.remove();
                if (gallery.children.length === 0) {
                    emptyState.style.display = 'flex';
                    emptyState.querySelector('p').textContent = 'Directory is empty.';
                }
            }, 300);

        } catch (err) {
            alert(`Error: ${err.message}`);
            // Restore card visually
            cardElement.style.opacity = '1';
            cardElement.style.pointerEvents = 'auto';
        }
    }

    // Handle Upload
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (!fileInput.files || fileInput.files.length === 0) {
            alert('Please select at least one image to upload.');
            return;
        }

        showLoading();

        const formData = new FormData(form);

        try {
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Upload failed');
            }

            renderImages(data.urls);
            // Reset file input
            fileInput.value = '';
            fileCountText.textContent = 'Drag & drop or click to browse';
            fileCountText.style.color = 'var(--text-muted)';

        } catch (err) {
            showError(`Error: ${err.message}`);
        } finally {
            hideLoading();
        }
    });

    // Handle Fetch
    btnFetch.addEventListener('click', async () => {
        // Validate credentials before fetching
        const host = document.getElementById('host').value;
        const port = document.getElementById('port').value;
        const user = document.getElementById('user').value;
        const password = document.getElementById('password').value;
        const folder = document.getElementById('folder').value;
        const domain = document.getElementById('domain').value;

        if (!host || !user || !password) {
            alert('Please fill in Hostname, Username, and Password to fetch images.');
            return;
        }

        showLoading();

        const payload = { host, port, user, password, folder, domain };

        try {
            const response = await fetch('/api/images', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Fetch failed');
            }

            emptyState.style.display = 'none';
            renderImages(data.urls);

        } catch (err) {
            showError(`Unexpected Error: ${err.message}`);
            emptyState.style.display = 'flex';
        } finally {
            hideLoading();
        }
    });

    // Handle Delete
    const btnDelete = document.getElementById('btn-delete');
    if (btnDelete) {
        btnDelete.addEventListener('click', async () => {
            const host = document.getElementById('host').value;
            const port = document.getElementById('port').value;
            const user = document.getElementById('user').value;
            const password = document.getElementById('password').value;
            const folder = document.getElementById('folder').value;
            const domain = document.getElementById('domain').value;

            if (!host || !user || !password) {
                alert('Please fill in Hostname, Username, and Password to delete a folder.');
                return;
            }

            if (!confirm(`Are you SURE you want to permanently delete the folder "${folder || 'uploads'}" and all its contents? This cannot be undone.`)) {
                return;
            }

            showLoading();

            const payload = { host, port, user, password, folder, domain };

            try {
                const response = await fetch('/api/delete-folder', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                const data = await response.json();
                
                if (!response.ok) {
                    throw new Error(data.error || 'Delete failed');
                }

                alert(`Success: ${data.message}`);
                emptyState.style.display = 'flex';
                emptyState.querySelector('p').textContent = `Folder '${data.folder}' was deleted.`;
                gallery.innerHTML = '';

            } catch (err) {
                showError(`Unexpected Error: ${err.message}`);
            } finally {
                hideLoading();
            }
        });
    }

    // Float Label Fix: Ensure labels start above if inputs already have text (browser autofill)
    setTimeout(() => {
        const inputs = document.querySelectorAll('.input-group input');
        inputs.forEach(input => {
            if(input.value) {
                input.focus();
                input.blur();
            }
        });
    }, 100);
});
