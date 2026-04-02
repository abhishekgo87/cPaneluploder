# Hostinger FTP Uploader Pro 🚀

A premium, modern, and high-performance web-based FTP client specifically designed for uploading images and managing files on Hostinger (or any cPanel) remote servers.

![Luxury Interface](https://img.shields.io/badge/UI-Luxury_Glassmorphism-blueviolet)
![Tech Stack](https://img.shields.io/badge/Stack-Node.js_|_Express_|_FTP-blue)

---

## ✨ Features

*   **Luxury UI**: A state-of-the-art "Glassmorphism" interface with fluid animations and a responsive dark theme.
*   **Dynamic Folder Management**: Upload images to any folder in your `public_html`. If the folder doesn't exist, the app creates it for you!
*   **Individual & Bulk Deletion**: 
    *   **Delete Folder**: Wipe out an entire directory and all its contents with one click.
    *   **Delete File**: Hover over any image in the gallery to reveal a delete button for individual asset management.
*   **Dynamic Domain Mapping**: Generate public URLs for your images using your own custom domain name.
*   **Smart `public_html` Handling**: Automatically detects if your FTP user lands inside or outside the `public_html` directory.
*   **Real-time Feedback**: Staggered gallery animations and a glowing neon loader ring for a premium user experience.

---

## 🛠️ Technologies Used

*   **Frontend**: 
    *   HTML5 & Vanilla CSS (Custom Keyframe Animations)
    *   JavaScript (Fetch API & DOM Manipulation)
*   **Backend**: 
    *   [Node.js](https://nodejs.org/) & [Express](https://expressjs.com/)
    *   [basic-ftp](https://www.npmjs.com/package/basic-ftp) (Async FTP Client)
    *   [Multer](https://www.npmjs.com/package/multer) (Multipart/form-data for file uploads)
    *   [Nodemon](https://www.npmjs.com/package/nodemon) (Auto-restart during development)

---

## 🚀 Getting Started

### Prerequisites

*   **Node.js** (v14.x or higher)
*   **npm** (Node Package Manager)

### Installation

1.  **Clone the project** (or download the source files):
    ```bash
    git clone <your-repo-link>
    cd cPaneluploder
    ```

2.  **Install dependencies**:
    ```bash
    npm install
    ```

3.  **Run the application**:
    *   For **Development** (with auto-restart):
        ```bash
        npm run dev
        ```
    *   For **Production**:
        ```bash
        npm start
        ```

4.  **Open in Browser**:
    Visit `http://localhost:3000` to start managing your files!

---

## 📖 How to Use

1.  **Enter Connection Details**: Fill in your FTP Host, Port (usually 21), Username, and Password.
2.  **Set Directory**: 
    *   Enter a **Public Domain** (e.g., `mysite.com`) to generate working public links.
    *   Choose a **Target Folder** (e.g., `assets/images`).
3.  **Upload**: Select images (multiple allowed) and click **Upload Items**.
4.  **Manage**:
    *   Click **Fetch Folder** to see what's already on the server.
    *   Hover over an image to find the **×** button for individual deletion.
    *   Click **Delete Folder** to wipe the entire directory.

---

## 📂 Project Structure

```
cPaneluploder/
├── public/                 # Frontend assets
│   ├── index.html          # Main structure
│   ├── styles.css          # Luxury styling & animations
│   └── app.js              # Frontend logic (Fetch)
├── temp_uploads/           # Temporary storage (Cleared automatically)
├── server.js               # Backend Express & FTP logic
├── package.json            # Scripts & dependencies
└── README.md               # You are here!
```

---

## ⚠️ Troubleshooting

> [!IMPORTANT]
> **Error 550 (No such file or directory)**:
> This app is optimized for Hostinger. Some FTP logins put you directly inside `public_html`. Our smart logic handles this automatically! If you still face issues, ensure your FTP user has **Read/Write permissions**.

---

## 🔒 Security

*   **No Persistence**: Your FTP passwords are NOT stored in any database. They are only held in memory for the duration of the request.
*   **Folder Protection**: Always be careful before clicking **Delete Folder**, as this action is permanent!

---

## 📜 License

Distributed under the MIT License. See `LICENSE` for more information.
