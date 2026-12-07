import React from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export const Terms = ({ onClose }: { onClose: () => void }) => {
  const { tr } = useLanguage();
  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#0A0A0A] border border-[#DC143C]/30 rounded-2xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <h3 className="text-white font-bold uppercase tracking-widest">
            {tr('Regulamin', 'Nutzungsbedingungen')}
          </h3>
          <button onClick={onClose} className="text-white/50 hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto text-white/70 text-sm space-y-4 custom-scrollbar">
          <h4 className="text-white font-bold">{tr('1. Postanowienia ogólne', '1. Allgemeine Bestimmungen')}</h4>
          <p>
            {tr(
              'Niniejszy regulamin określa zasady korzystania z serwisu raport-finansowy24.pl. Wydawcą i operatorem serwisu jest Zespół RaportFinansowy24 (kontakt: raportfinansowy24@gmail.com).',
              'Diese Nutzungsbedingungen regeln die Nutzung des Portals raport-finansowy24.pl. Herausgeber und Betreiber ist das Team von RaportFinansowy24 (Kontakt: raportfinansowy24@gmail.com).'
            )}
          </p>
          
          <h4 className="text-white font-bold">{tr('2. Zasady korzystania', '2. Nutzungsregeln')}</h4>
          <p>
            {tr(
              'Użytkownik zobowiązuje się do korzystania z serwisu zgodnie z prawem i zasadami współżycia społecznego.',
              'Der Nutzer verpflichtet sich, den Dienst im Einklang mit dem geltenden Recht und den guten Sitten zu nutzen.'
            )}
          </p>

          <h4 className="text-white font-bold">{tr('3. Odpowiedzialność', '3. Haftung')}</h4>
          <p>
            {tr(
              'Serwis RaportFinansowy24 nie ponosi odpowiedzialności za decyzje finansowe podejmowane przez użytkowników na podstawie informacji zawartych w serwisie. Prezentowane materiały i kalkulacje mają charakter wyłącznie informacyjny i analityczny.',
              'RaportFinansowy24 haftet nicht für finanzielle Entscheidungen, die Nutzer auf Grundlage der im Portal enthaltenen Informationen treffen. Alle Materialien und Berechnungen dienen ausschließlich zu Informations- und Analysezwecken.'
            )}
          </p>
        </div>
      </div>
    </div>
  );
};
