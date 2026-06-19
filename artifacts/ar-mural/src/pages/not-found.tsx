export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-950">
      <div className="text-center space-y-3 px-6">
        <p className="text-5xl font-bold text-white">404</p>
        <p className="text-gray-400 text-sm">Page not found</p>
        <a href="/" className="block text-sm text-gray-600 hover:text-gray-400 transition-colors">
          ← Go home
        </a>
      </div>
    </div>
  );
}
