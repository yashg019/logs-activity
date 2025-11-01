import React from "react";
import UploadFile from "./components/UploadFile.jsx";
import SearchForm from "./components/SearchForm.jsx";

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center py-10">
      <h1 className="text-3xl font-bold mb-8 text-gray-800">
        Event Log Manager
      </h1>

      {/* Upload Section */}
      <div className="w-full max-w-md mb-8">
        <UploadFile />
      </div>

      {/* Search Section */}
      <div className="w-full max-w-2xl">
        <SearchForm />
      </div>
    </div>
  );
}
