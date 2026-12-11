import { Link } from "react-router-dom";
import { FaLinkedin, FaGithub } from "react-icons/fa";

const Footer = () => {
  return (
    <footer className="mt-20 bg-slate-900 text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-4">
        <div>
          <h2 className="text-3xl font-bold text-blue-400">Bazaar</h2>
          <p className="mt-4 leading-7 text-gray-400">
            Smart multi-vendor marketplace powered by modern React and Node.js experiences.
          </p>
        </div>

        <div>
          <h3 className="mb-5 text-xl font-semibold">Quick Links</h3>
          <ul className="space-y-3 text-gray-400">
            <li><Link to="/" className="transition hover:text-blue-400">Home</Link></li>
            <li><Link to="/products" className="transition hover:text-blue-400">Products</Link></li>
            <li><Link to="/seller" className="transition hover:text-blue-400">Seller Dashboard</Link></li>
            <li><Link to="/about" className="transition hover:text-blue-400">About</Link></li>
            <li><Link to="/contact" className="transition hover:text-blue-400">Contact</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-5 text-xl font-semibold">Shop</h3>
          <Link to="/products" className="text-gray-400 hover:text-blue-400">Browse categories</Link>
        </div>

        <div>
          <h3 className="mb-5 text-xl font-semibold">Connect</h3>
          <div className="flex gap-5 text-2xl">
            <a href="https://www.linkedin.com/in/aditya-tiwari-a99739342/" aria-label="LinkedIn"><FaLinkedin className="hover:text-blue-400" /></a>
            <a href="https://github.com/AdityaaaTiwari" aria-label="GitHub"><FaGithub className="hover:text-blue-400" /></a>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-700 py-5 text-center text-gray-400">
        © 2026 Bazaar Marketplace | Developer: Aditya Tiwari
      </div>
    </footer>
  );
};

export default Footer;