import React, { useState } from "react";
import axios from "axios";

export default function UploadFile() {
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const uploadFile = async () => {
    if (!file) return alert("Select a file first!");
    const formData = new FormData();
    formData.append("file", file);

    try {
      setMessage("");
      setProgress(0);
      setIsProcessing(true);

      const response = await axios.post("http://localhost:8000/upload/", formData, {
        onUploadProgress: (e) =>
          setProgress(Math.round((e.loaded * 100) / e.total)),
      });

      const taskId = response.data.task_id;
      setMessage("Processing file...");

      const interval = setInterval(async () => {
        const { data } = await axios.get(`http://localhost:8000/task-status/${taskId}/`);
        if (data.status === "SUCCESS") {
          clearInterval(interval);
          setMessage("✅ Ingestion complete!");
          setIsProcessing(false);
        } else if (data.status === "FAILURE") {
          clearInterval(interval);
          setMessage("❌ Ingestion failed.");
          setIsProcessing(false);
        }
      }, 3000);
    } catch (err) {
      console.error(err);
      setMessage("❌ Upload failed");
      setIsProcessing(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-lg w-full max-w-md mx-auto border border-gray-200">
      <h3 className="text-lg font-semibold text-center mb-4 text-gray-800">
        Upload File
      </h3>

      <input
        type="file"
        onChange={(e) => setFile(e.target.files[0])}
        className="w-full mb-3 text-sm text-gray-700 file:mr-3 file:py-2 file:px-4 
                   file:rounded-md file:border-0 file:font-medium 
                   file:bg-gray-200 file:text-gray-700 hover:file:bg-gray-300 
                   border border-gray-300 rounded-md p-2 focus:ring-2 
                   focus:ring-blue-400 focus:outline-none"
      />

      <button
        onClick={uploadFile}
        disabled={isProcessing}
        className={`w-full py-2.5 rounded-md font-medium transition-all duration-300 ${
          isProcessing
            ? "bg-gray-400 cursor-not-allowed text-white"
            : "bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
        }`}
      >
        {isProcessing ? "Processing..." : "Upload"}
      </button>

      {progress > 0 && (
        <div className="mt-4 bg-gray-200 rounded-full h-3 overflow-hidden">
          <div
            className="bg-green-600 h-3 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {message && (
        <p
          className={`mt-3 text-center font-medium ${
            message.includes("✅")
              ? "text-green-600"
              : message.includes("❌")
              ? "text-red-600"
              : "text-gray-700"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
