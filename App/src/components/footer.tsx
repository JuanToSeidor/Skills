export const Footer = () => {
    return (
        <footer className="bg-seidor-main text-neutral-500 py-10 px-6 text-center ">

            <div className="flex justify-between items-center">
                <div className="footer-brand">
                    <img src="/img/Logowtsm.png" alt="Logo Skills" />
                </div>
                <div className="footer-links flex gap-4">
                    <a href="#">Inicio</a>
                    <a href="#">Cursos</a>
                    <a href="#">Certificados</a>
                </div>
            </div>

            <p className="mt-4 opacity-50">© 2026 SEIDOR. Todos los derechos reservados.</p>
        </footer>
    );
};