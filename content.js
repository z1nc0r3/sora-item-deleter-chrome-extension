// Sora Image Downloader & Deleter
(function () {
  "use strict";

  let bearerToken = null;

  function loadBearerToken() {
    return new Promise((resolve) => {
      if (bearerToken !== null) {
        resolve(bearerToken);
        return;
      }

      if (!chrome.storage || !chrome.storage.local) {
        console.warn('Chrome storage API unavailable');
        bearerToken = '';
        resolve(bearerToken);
        return;
      }

      chrome.storage.local.get(['bearerToken'], (result) => {
        if (chrome.runtime && chrome.runtime.lastError) {
          console.error('Token load error', chrome.runtime.lastError);
          bearerToken = '';
        } else {
          bearerToken = (result && result.bearerToken) || '';
        }
        resolve(bearerToken);
      });
    });
  }

  if (chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local' && changes.bearerToken) {
        bearerToken = changes.bearerToken.newValue || '';
      }
    });
  }

  loadBearerToken();

  // Convert WebP to PNG and download
  function downloadAsPNG(imageUrl, filename) {
    fetch(imageUrl)
      .then((res) => res.blob())
      .then((blob) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          canvas.getContext("2d").drawImage(img, 0, 0);

          canvas.toBlob((pngBlob) => {
            const url = URL.createObjectURL(pngBlob);
            const a = document.createElement("a");
            a.href = url;
            a.download = filename.replace(".webp", ".png");
            a.click();
            URL.revokeObjectURL(url);
          }, "image/png");
        };
        img.src = URL.createObjectURL(blob);
      });
  }

  // Delete generation permanently
  async function deleteGeneration(genId, tile) {
    const token = await loadBearerToken();
    if (!token) {
      alert("Set the bearer token in the extension popup before deleting.");
      return;
    }

    try {
      const res = await fetch(`https://sora.chatgpt.com/backend/generations/${genId}`, {
        method: "DELETE",
        headers: {
          authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        tile.style.opacity = "0.3";
        setTimeout(() => tile.remove(), 300);
      } else {
        alert("Delete failed");
      }
    } catch (err) {
      alert("Delete error");
    }
  }

  // Add download and delete buttons
  function addButtons(tile) {
    if (tile.querySelector(".sora-dl-btn")) return;

    const img = tile.querySelector('img[src*="videos.openai.com"]');
    const link = tile.querySelector('a[href^="/g/"]');
    if (!img || !link) return;

    const genId = link.href.split("/g/")[1];
    const container = tile.querySelector(".absolute.right-2.top-2");
    if (!container) return;

    const overlayParent = container.parentElement;
    if (!overlayParent) return;
    if (!overlayParent.style.position) {
      overlayParent.style.position = "relative";
    }

    // Ensure delete actions container exists in the bottom-left corner
    let deleteContainer = overlayParent.querySelector(".sora-delete-container");
    if (!deleteContainer) {
      deleteContainer = document.createElement("div");
      deleteContainer.className =
        "sora-delete-container absolute left-2 bottom-2 flex flex-col gap-1";
      overlayParent.appendChild(deleteContainer);
    }

    // Download button
    const dlBtn = document.createElement("button");
    dlBtn.className =
      "sora-dl-btn gap-1.5 items-center justify-center whitespace-nowrap text-sm font-semibold focus-visible:outline-none w-6 h-6 rounded-full hidden text-white hover:bg-white/15 group-hover/tile:flex";
    dlBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"></circle>
      <path fill="currentColor" d="M12 7.1a.9.9 0 0 1 .9.9v4l-.05 1.9 1.514-1.536a.9.9 0 1 1 1.272 1.272l-3 3a.9.9 0 0 1-1.272 0l-3-3a.9.9 0 0 1 1.272-1.272L11.15 13.9 11.1 12V8a.9.9 0 0 1 .9-.9"></path>
    </svg>`;

    dlBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const filename =
        img.src.split("/").pop().split("?")[0] || "sora-image.webp";
      downloadAsPNG(img.src, filename);
    };

    // Delete button (permanent)
    const delBtn = document.createElement("button");
    delBtn.className =
      "sora-del-btn gap-1.5 items-center justify-center whitespace-nowrap text-sm font-semibold focus-visible:outline-none w-6 h-6 rounded-full hidden text-white hover:bg-red-500/80 group-hover/tile:flex";
    delBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24">
      <path fill="currentColor" d="M6.3 6.3a1 1 0 0 1 1.4 0L12 10.6l4.3-4.3a1 1 0 1 1 1.4 1.4L13.4 12l4.3 4.3a1 1 0 0 1-1.4 1.4L12 13.4l-4.3 4.3a1 1 0 0 1-1.4-1.4L10.6 12 6.3 7.7a1 1 0 0 1 0-1.4Z"></path>
    </svg>`;

    delBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      deleteGeneration(genId, tile);
    };

    deleteContainer.appendChild(delBtn);
    container.insertBefore(dlBtn, container.firstChild);
  }

  // Watch for images
  function init() {
    setInterval(() => {
      document.querySelectorAll(".group\\/tile").forEach(addButtons);
    }, 1000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
