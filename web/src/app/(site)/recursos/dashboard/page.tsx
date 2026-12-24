import { ContentPage, PageContent } from '@/components/landing/ContentPage';

export default function Page() {
  return <ContentPage content={{
    title: 'Dashboard em tempo real',
    subtitle: 'Visualize todos os seus dispositivos, sensores e atuadores em um único painel. Atualizações ao vivo via WebSocket com latência média de 120ms.',
    badge: 'Recursos',
    sections: [
      { heading: 'Visão consolidada', body: 'Acompanhe milhares de dispositivos em tempo real, agrupados por localização, tipo ou projeto. Filtros e busca instantânea ajudam a encontrar qualquer dispositivo em segundos.' },
      { heading: 'Métricas ao vivo', body: 'Sinal Wi-Fi, memória livre, tempo ligado e o estado de cada aparelho — relidos do banco a cada poucos segundos, sem recarregar a página. Os gráficos são SVG, desenhados com o histórico que a placa mandou.' },
      { heading: 'Mapa de dispositivos', body: 'Visualização geográfica com pins de status para frotas distribuídas em múltiplas localidades.' },
    ],
    cta: { text: 'Ver dashboard', href: '/painel' },
  }} />;
}
