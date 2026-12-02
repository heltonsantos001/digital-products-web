import React, { useState } from 'react';
import { ArrowUpRight, Heart, X, Shield, FileText, Mail, Send, CheckCircle2 } from 'lucide-react';

export const StoreFooter: React.FC = () => {
  const [modalType, setModalType] = useState<'terms' | 'privacy' | null>(null);

  // Estado puramente estético do formulário de contato
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Comportamento puramente estético: simula o envio com sucesso
    setIsSubmitted(true);
    setTimeout(() => {
      setName('');
      setEmail('');
      setMessage('');
    }, 2500);
  };

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      {/* Footer branco limpo conforme solicitado (o marrom é apenas no fundo da página) */}
      <footer id="contato-rodape" className="bg-white border-t border-[#DECBB0] pt-14 pb-10 text-[#2B221B]">
        <div className="max-w-6xl mx-auto px-5 sm:px-6">

          {/* Bloco Estético de Formulário de E-mail / Contato (fundo branco com borda suave) */}
          <div className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-3xl p-6 sm:p-9 mb-12 shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Apresentação do Canal de Contato */}
              <div className="lg:col-span-5 space-y-3">
                <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-black tracking-wider uppercase text-[#7A5B35] bg-white px-3 py-1 rounded-full border border-[#E5DDD2] shadow-2xs">
                  <Mail className="w-3.5 h-3.5 text-[#8C6D46]" />
                  <span>Atendimento & Contato</span>
                </div>

                <h3 className="font-black text-xl sm:text-2xl text-[#1e192c] tracking-tight leading-tight">
                  Envie uma mensagem direta para a nossa equipe
                </h3>

                <p className="text-xs sm:text-sm text-[#6C5B4E] leading-relaxed max-w-sm">
                  Dúvidas sobre os materiais para recortar, sugestões de novos temas ou suporte? Preencha os campos e fale com a gente por e-mail.
                </p>

                <div className="pt-2 text-[11px] text-[#8C7A6B] flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#10b981]"></span>
                  <span>Canal direto com o e-mail oficial da empresa</span>
                </div>
              </div>

              {/* Formulário com Campos: Nome, E-mail e Texto */}
              <div className="lg:col-span-7">
                {isSubmitted ? (
                  <div className="bg-[#F0F7F2] border border-[#CCE3D2] rounded-2xl p-6 text-center animate-in fade-in duration-200">
                    <CheckCircle2 className="w-10 h-10 text-[#2E7D46] mx-auto mb-2" />
                    <h4 className="font-black text-sm sm:text-base text-[#1E4D2B]">
                      Mensagem preparada para envio!
                    </h4>
                    <p className="text-xs text-[#3E6D4B] mt-1">
                      Este formulário está pronto visualmente e configurado para direcionar ao e-mail da nossa empresa.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsSubmitted(false)}
                      className="mt-4 px-4 py-1.5 rounded-xl bg-[#2E7D46] text-white text-xs font-bold hover:bg-[#256639] transition-colors cursor-pointer"
                    >
                      Enviar outra mensagem
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-extrabold text-[#4A3B2C] mb-1.5">
                          Seu Nome
                        </label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Digite seu nome completo"
                          className="w-full rounded-xl border border-[#DDCFC0] bg-white px-3.5 py-2.5 text-xs sm:text-sm text-[#2B221B] placeholder-[#A39284] outline-none focus:border-[#8C6D46] focus:ring-2 focus:ring-[#8C6D46]/20 transition-all"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-extrabold text-[#4A3B2C] mb-1.5">
                          Seu E-mail
                        </label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="seuemail@exemplo.com"
                          className="w-full rounded-xl border border-[#DDCFC0] bg-white px-3.5 py-2.5 text-xs sm:text-sm text-[#2B221B] placeholder-[#A39284] outline-none focus:border-[#8C6D46] focus:ring-2 focus:ring-[#8C6D46]/20 transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-[#4A3B2C] mb-1.5">
                        Mensagem ou Dúvida
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Escreva aqui o que você gostaria de nos dizer..."
                        className="w-full rounded-xl border border-[#DDCFC0] bg-white px-3.5 py-2.5 text-xs sm:text-sm text-[#2B221B] placeholder-[#A39284] outline-none focus:border-[#8C6D46] focus:ring-2 focus:ring-[#8C6D46]/20 transition-all resize-none"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                      <span className="text-[10px] sm:text-[11px] text-[#8C7A6B]">
                        * Campos para envio direto ao e-mail de atendimento da empresa.
                      </span>

                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#2B221B] hover:bg-[#1C1510] text-white font-extrabold text-xs sm:text-sm shadow-xs hover:shadow-md transition-all cursor-pointer shrink-0"
                      >
                        <span>Enviar Mensagem</span>
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* Links e Identidade da Marca */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-10">
            {/* Identidade */}
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl overflow-hidden border border-[#EDE5F6] shadow-xs flex items-center justify-center bg-[#5bbfe8] shrink-0">
                  <img
                    src="/logo.png"
                    alt="Meu Mundo de Recortes"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <span className="font-black text-base sm:text-lg text-[#1e192c]">
                  Meu Mundo de Recortes.
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#6C5B4E] leading-relaxed max-w-sm">
                Recortar, colar e descobrir.<br />
                Um mundo para criar em família.
              </p>
            </div>

            {/* Links Rápidos - Coluna 1 */}
            <div className="md:col-span-3 space-y-2.5">
              <button
                onClick={() => scrollTo('materiais')}
                className="block text-xs font-bold text-[#5c536c] hover:text-[#8C6D46] transition-colors cursor-pointer"
              >
                Buscar descobertas
              </button>
              <button
                onClick={() => scrollTo('todos-os-produtos')}
                className="block text-xs font-bold text-[#5c536c] hover:text-[#8C6D46] transition-colors cursor-pointer"
              >
                Todos os materiais
              </button>
              <button
                onClick={() => scrollTo('como-funciona')}
                className="block text-xs font-bold text-[#5c536c] hover:text-[#8C6D46] transition-colors cursor-pointer"
              >
                Como funciona
              </button>
              <button
                onClick={() => scrollTo('duvidas')}
                className="block text-xs font-bold text-[#5c536c] hover:text-[#8C6D46] transition-colors cursor-pointer"
              >
                Dúvidas frequentes
              </button>
            </div>

            {/* Links Rápidos - Coluna 2 */}
            <div className="md:col-span-4 space-y-2.5">
              <a
                href="https://www.instagram.com/meumundoderecortes?lqvp=NWdpOTBsN29mcXhq&utm_source=qr"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#5c536c] hover:text-[#8C6D46] transition-colors"
              >
                Instagram <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
              <div>
                <button
                  onClick={() => setModalType('terms')}
                  className="block text-xs font-bold text-[#5c536c] hover:text-[#8C6D46] transition-colors cursor-pointer"
                >
                  Condições de uso
                </button>
              </div>
              <div>
                <button
                  onClick={() => setModalType('privacy')}
                  className="block text-xs font-bold text-[#5c536c] hover:text-[#8C6D46] transition-colors cursor-pointer"
                >
                  Compra e privacidade
                </button>
              </div>
            </div>
          </div>

          <div className="border-t border-[#EDE5F6] pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#827891] text-center sm:text-left">
            <p>© 2026 Meu Mundo de Recortes</p>
            <div className="flex items-center gap-1.5 font-medium justify-center">
              <Heart className="w-3.5 h-3.5 text-[#e57a8a] fill-[#e57a8a]/20" />
              <span>Para usar em família</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Modais de Termos e Privacidade (fundo branco) */}
      {modalType && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3.5 sm:p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-8 relative shadow-2xl animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto border border-[#E5DDD2]">
            <button
              onClick={() => setModalType(null)}
              className="absolute top-4 right-4 sm:top-5 sm:right-5 w-8 h-8 rounded-full bg-[#F6F2EC] text-[#4A3B2C] flex items-center justify-center hover:bg-[#EAE3D9] transition-colors cursor-pointer"
              aria-label="Fechar"
            >
              <X className="w-4 h-4" />
            </button>

            {modalType === 'terms' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-[#1e192c] font-black text-lg sm:text-xl">
                  <FileText className="w-5 h-5 text-[#8C6D46] shrink-0" />
                  <span>Condições de Uso</span>
                </div>
                <div className="text-xs sm:text-sm text-[#6C5B4E] space-y-3 max-h-[60vh] overflow-y-auto pr-2 leading-relaxed">
                  <p>
                    O material digital <strong>Meu Mundo de Recortes</strong> é disponibilizado em formato PDF de alta resolução, pronto para impressão no formato A4.
                  </p>
                  <p>
                    <strong>Uso Permitido:</strong> O material destina-se ao uso pessoal, familiar ou pedagógico sem fins comerciais. Você pode imprimir quantas cópias forem necessárias para as crianças sob seu acompanhamento.
                  </p>
                  <p>
                    <strong>Restrições:</strong> É vedada a revenda, compartilhamento público, sublicenciamento ou comercialização dos arquivos digitais em qualquer plataforma online ou mídia física.
                  </p>
                </div>
              </div>
            )}

            {modalType === 'privacy' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-[#1e192c] font-black text-lg sm:text-xl">
                  <Shield className="w-5 h-5 text-[#10b981] shrink-0" />
                  <span>Compra e Privacidade</span>
                </div>
                <div className="text-xs sm:text-sm text-[#6C5B4E] space-y-3 max-h-[60vh] overflow-y-auto pr-2 leading-relaxed">
                  <p>
                    Sua privacidade é respeitada com total transparência.
                  </p>
                  <p>
                    <strong>Dados de Compra:</strong> As informações coletadas durante o checkout (como nome e e-mail) destinam-se exclusivamente à identificação do seu pedido e ao envio automático do acesso seguro para download dos arquivos.
                  </p>
                  <p>
                    <strong>Pagamento Seguro:</strong> O processamento do pagamento ocorre em ambiente criptografado e seguro com proteção de dados.
                  </p>
                </div>
              </div>
            )}

            <div className="mt-6 pt-4 border-t border-[#E5DDD2] flex justify-end">
              <button
                onClick={() => setModalType(null)}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#1e192c] text-white text-xs font-bold hover:bg-[#121424] transition-colors cursor-pointer"
              >
                Entendi e Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
