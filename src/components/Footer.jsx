const Footer = () => {
  return (
    <footer className="bg-[#050505] text-white py-16 px-6 md:px-12 border-t border-white/10 select-none relative z-10">
      <div className="max-w-7xl mx-auto flex flex-col space-y-12">
        
        {/* Top Section: Brand & Quick Links */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 pb-12 border-b border-white/10">
          <div className="space-y-2">
            <div className="text-2xl font-black text-red-600 tracking-tighter flex items-center gap-2 drop-shadow-[0_2px_15px_rgba(220,38,38,0.9)]">
              GOUTHAM<span className="w-1.5 h-1.5 rounded-full bg-white inline-block"></span>
            </div>
            <p className="text-xs font-mono text-white/70 tracking-widest uppercase">
              // WEBSITES FOR YOUR BUSINESS &bull; MADE WITH CARE
            </p>
          </div>

          {/* Quick Navigation Links */}
          <nav className="flex flex-wrap gap-6 md:gap-8 text-xs font-mono uppercase tracking-widest text-white/85">
            <a href="#expertise" className="hover:text-red-500 transition-colors">Services</a>
            <a href="#projects" className="hover:text-red-500 transition-colors">Projects</a>
            <a href="#reviews" className="hover:text-red-500 transition-colors">Reviews</a>
            <a href="#contact" className="hover:text-red-500 transition-colors">Contact</a>
          </nav>
        </div>

        {/* Middle Section: Socials & External Profiles */}
        <div className="flex justify-end text-xs font-mono text-white/70">
          <p>Based in Hyderabad, India</p>
        </div>

        {/* Bottom Copyright & Cinematic Tagline */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 pt-6 border-t border-white/5 text-[11px] font-mono text-white/70 uppercase tracking-widest">
          <p>&copy; {new Date().getFullYear()} Rodda Goutham. All Rights Reserved.</p>
          <p className="text-red-500/80">A WEBSITE BUILT WITH CARE</p>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
