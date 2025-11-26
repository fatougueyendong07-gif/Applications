import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Types pour les données d'export
export interface ExportData {
  metrics: {
    total: number;
    resolved: number;
    validated: number;
    averageResolutionTimeHours: number;
    resolutionRate: number;
    satisfactionRate: number | null;
  };
  incidents: any[];
  technicians?: any[];
  assets?: any[];
  resolutionTimeEvolution?: Array<{
    incidentNumber: number;
    ticketNumber: string;
    resolutionTimeHours: number;
    date: string;
  }>;
  trendData?: Array<{
    date: string;
    total: number;
    résolus: number;
    validés: number;
    fermés: number;
  }>;
}

// Export Excel
export function exportToExcel(data: ExportData) {
  const workbook = XLSX.utils.book_new();

  // Onglet 1: Résumé des KPIs
  const kpiData = [
    ['Indicateur', 'Valeur'],
    ['Requêtes réussies', data.metrics.resolved || 0],
    ['Temps moyen de résolution (heures)', data.metrics.averageResolutionTimeHours != null ? data.metrics.averageResolutionTimeHours.toFixed(2) : 'N/A'],
    ['Taux de résolution (%)', data.metrics.resolutionRate != null ? data.metrics.resolutionRate.toFixed(1) : 'N/A'],
    ['Taux de satisfaction (/5)', data.metrics.satisfactionRate !== null && data.metrics.satisfactionRate !== undefined && data.metrics.satisfactionRate > 0 ? `${data.metrics.satisfactionRate.toFixed(1)}/5` : 'N/A'],
    ['Total des incidents', data.metrics.total || 0],
    ['Incidents validés', data.metrics.validated || 0],
    ['Date de génération', new Date().toLocaleDateString('fr-FR')],
  ];
  const kpiSheet = XLSX.utils.aoa_to_sheet(kpiData);
  XLSX.utils.book_append_sheet(workbook, kpiSheet, 'Résumé KPIs');

  // Onglet 2: Liste des incidents
  const incidentsData = data.incidents.map(incident => ({
    'Ticket': incident.ticketNumber,
    'Titre': incident.title,
    'Type': incident.type === 'hardware' ? 'Matériel' : 'Applicatif',
    'Priorité': incident.priority === 'critical' ? 'Critique' : 
                incident.priority === 'high' ? 'Haute' : 
                incident.priority === 'medium' ? 'Moyenne' : 'Basse',
    'Statut': incident.status === 'open' ? 'Ouvert' :
              incident.status === 'assigned' ? 'Assigné' :
              incident.status === 'resolved' ? 'Résolu' :
              incident.status === 'validated' ? 'Validé' :
              incident.status === 'closed' ? 'Fermé' : incident.status,
    'Date de création': new Date(incident.createdAt).toLocaleDateString('fr-FR'),
    'Date de résolution': incident.resolvedAt ? new Date(incident.resolvedAt).toLocaleDateString('fr-FR') : '',
    'Temps de résolution (heures)': incident.resolutionTimeHours || '',
    'Assigné à': incident.assignedToId ? `Technicien ${incident.assignedToId}` : 'Non assigné',
    'Créé par': incident.submittedById ? `Utilisateur ${incident.submittedById}` : '',
    'Description': incident.description?.substring(0, 200) || '',
  }));
  const incidentsSheet = XLSX.utils.json_to_sheet(incidentsData);
  XLSX.utils.book_append_sheet(workbook, incidentsSheet, 'Liste des incidents');

  // Onglet 3: Statistiques par priorité
  const priorityStats = data.incidents.reduce((acc, incident) => {
    const priority = incident.priority === 'critical' ? 'Critique' : 
                    incident.priority === 'high' ? 'Haute' : 
                    incident.priority === 'medium' ? 'Moyenne' : 'Basse';
    acc[priority] = (acc[priority] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const priorityData = [
    ['Priorité', 'Nombre', 'Pourcentage (%)'],
    ...Object.entries(priorityStats).map(([priority, count]) => [
      priority,
      count,
      ((count / data.incidents.length) * 100).toFixed(1)
    ])
  ];
  const prioritySheet = XLSX.utils.aoa_to_sheet(priorityData);
  XLSX.utils.book_append_sheet(workbook, prioritySheet, 'Statistiques par priorité');

  // Onglet 4: Statistiques par type
  const typeStats = data.incidents.reduce((acc, incident) => {
    const type = incident.type === 'hardware' ? 'Matériel' : 'Applicatif';
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const typeData = [
    ['Type', 'Nombre', 'Pourcentage (%)'],
    ...Object.entries(typeStats).map(([type, count]) => [
      type,
      count,
      ((count / data.incidents.length) * 100).toFixed(1)
    ])
  ];
  const typeSheet = XLSX.utils.aoa_to_sheet(typeData);
  XLSX.utils.book_append_sheet(workbook, typeSheet, 'Statistiques par type');

  // Onglet 5: Statistiques par statut
  const statusStats = data.incidents.reduce((acc, incident) => {
    const status = incident.status === 'open' ? 'Ouvert' :
                   incident.status === 'assigned' ? 'Assigné' :
                   incident.status === 'resolved' ? 'Résolu' :
                   incident.status === 'validated' ? 'Validé' :
                   incident.status === 'closed' ? 'Fermé' : incident.status;
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const statusData = [
    ['Statut', 'Nombre', 'Pourcentage (%)'],
    ...Object.entries(statusStats).map(([status, count]) => [
      status,
      count,
      ((count / data.incidents.length) * 100).toFixed(1)
    ])
  ];
  const statusSheet = XLSX.utils.aoa_to_sheet(statusData);
  XLSX.utils.book_append_sheet(workbook, statusSheet, 'Statistiques par statut');

  // Onglet 6: Évolution du temps de résolution
  if (data.resolutionTimeEvolution && data.resolutionTimeEvolution.length > 0) {
    const evolutionData = [
      ['N° Incident', 'Ticket', 'Temps de résolution (heures)', 'Date de résolution'],
      ...data.resolutionTimeEvolution.map(item => [
        item.incidentNumber,
        item.ticketNumber,
        item.resolutionTimeHours.toFixed(2),
        item.date,
      ])
    ];
    const evolutionSheet = XLSX.utils.aoa_to_sheet(evolutionData);
    XLSX.utils.book_append_sheet(workbook, evolutionSheet, 'Évolution temps résolution');
  }

  // Onglet 7: Tendance des incidents (30 derniers jours)
  if (data.trendData && data.trendData.length > 0) {
    const trendData = [
      ['Date', 'Total incidents', 'Résolus', 'Validés', 'Fermés'],
      ...data.trendData.map(item => [
        item.date,
        item.total,
        item.résolus,
        item.validés,
        item.fermés,
      ])
    ];
    const trendSheet = XLSX.utils.aoa_to_sheet(trendData);
    XLSX.utils.book_append_sheet(workbook, trendSheet, 'Tendance 30 jours');
  }

  // Onglet 8: Liste des actifs
  if (data.assets && data.assets.length > 0) {
    const assetsData = data.assets.map(asset => ({
      'Numéro': asset.assetNumber || asset.id,
      'Nom': asset.name || '',
      'Type': asset.type || '',
      'Statut': asset.status === 'in_service' ? 'En service' :
                asset.status === 'broken' ? 'Cassé' :
                asset.status === 'maintenance' ? 'Maintenance' :
                asset.status === 'retired' ? 'Retiré' : asset.status || '',
      'Localisation': asset.location || 'Non assigné',
      'Modèle': asset.model || '',
      'Numéro de série': asset.serialNumber || '',
      'Date d\'achat': asset.purchaseDate ? new Date(asset.purchaseDate).toLocaleDateString('fr-FR') : '',
      'Date d\'expiration garantie': asset.warrantyExpiry ? new Date(asset.warrantyExpiry).toLocaleDateString('fr-FR') : '',
    }));
    const assetsSheet = XLSX.utils.json_to_sheet(assetsData);
    XLSX.utils.book_append_sheet(workbook, assetsSheet, 'Liste des actifs');
  }

  // Onglet 9: Statistiques des actifs par type
  if (data.assets && data.assets.length > 0) {
    const assetsByType = data.assets.reduce((acc, asset) => {
      const type = asset.type || 'unknown';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const typeLabels: Record<string, string> = {
      computer: "Ordinateur",
      phone: "Téléphone",
      printer: "Imprimante",
      monitor: "Moniteur",
      peripheral: "Périphérique",
      network: "Réseau",
      software: "Logiciel",
      cable: "Câble",
      consumable: "Consommable",
      rack: "Rayonnage",
      enclosure: "Enceinte",
      pdu: "PDU",
      passive: "Passif",
      unknown: "Autre",
    };

    const assetsTypeData = [
      ['Type', 'Nombre', 'Pourcentage (%)'],
      ...Object.entries(assetsByType).map(([type, count]) => [
        typeLabels[type] || type,
        count,
        ((count / data.assets!.length) * 100).toFixed(1)
      ])
    ];
    const assetsTypeSheet = XLSX.utils.aoa_to_sheet(assetsTypeData);
    XLSX.utils.book_append_sheet(workbook, assetsTypeSheet, 'Actifs par type');
  }

  // Onglet 10: Statistiques des actifs par statut
  if (data.assets && data.assets.length > 0) {
    const assetsByStatus = data.assets.reduce((acc, asset) => {
      const status = asset.status || 'unknown';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const statusLabels: Record<string, string> = {
      in_service: "En service",
      broken: "Cassé",
      maintenance: "Maintenance",
      retired: "Retiré",
      unknown: "Inconnu",
    };

    const assetsStatusData = [
      ['Statut', 'Nombre', 'Pourcentage (%)'],
      ...Object.entries(assetsByStatus).map(([status, count]) => [
        statusLabels[status] || status,
        count,
        ((count / data.assets!.length) * 100).toFixed(1)
      ])
    ];
    const assetsStatusSheet = XLSX.utils.aoa_to_sheet(assetsStatusData);
    XLSX.utils.book_append_sheet(workbook, assetsStatusSheet, 'Actifs par statut');
  }

  // Onglet 11: Statistiques des actifs par localisation
  if (data.assets && data.assets.length > 0) {
    const assetsByLocation = data.assets.reduce((acc, asset) => {
      const location = asset.location || 'Non assigné';
      acc[location] = (acc[location] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const assetsLocationData = [
      ['Localisation', 'Nombre', 'Pourcentage (%)'],
      ...Object.entries(assetsByLocation)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map(([location, count]) => [
          location,
          count,
          ((count / data.assets!.length) * 100).toFixed(1)
        ])
    ];
    const assetsLocationSheet = XLSX.utils.aoa_to_sheet(assetsLocationData);
    XLSX.utils.book_append_sheet(workbook, assetsLocationSheet, 'Actifs par localisation');
  }

  // Générer le fichier Excel
  const fileName = `Rapport_Incidents_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(workbook, fileName);
}

// Export PDF
export function exportToPDF(data: ExportData) {
  const doc = new jsPDF();
  
  // Page de couverture
  doc.setFontSize(20);
  doc.text('Rapport d\'Activité', 105, 40, { align: 'center' });
  doc.setFontSize(16);
  doc.text('Gestion des Incidents DSI', 105, 55, { align: 'center' });
  doc.setFontSize(12);
  doc.text(`Date de génération: ${new Date().toLocaleDateString('fr-FR')}`, 105, 70, { align: 'center' });
  
  // Résumé des KPIs
  doc.setFontSize(14);
  doc.text('Résumé des Indicateurs Clés', 14, 90);
  doc.setFontSize(10);
  
  const kpiY = 100;
  doc.text(`Requêtes réussies: ${data.metrics.resolved || 0}`, 14, kpiY);
  doc.text(`Temps moyen de résolution: ${data.metrics.averageResolutionTimeHours != null ? data.metrics.averageResolutionTimeHours.toFixed(2) : 'N/A'} heures`, 14, kpiY + 10);
  doc.text(`Taux de résolution: ${data.metrics.resolutionRate != null ? data.metrics.resolutionRate.toFixed(1) : 'N/A'}%`, 14, kpiY + 20);
  doc.text(`Taux de satisfaction: ${data.metrics.satisfactionRate !== null && data.metrics.satisfactionRate !== undefined && data.metrics.satisfactionRate > 0 ? `${data.metrics.satisfactionRate.toFixed(1)}/5` : 'N/A'}`, 14, kpiY + 30);
  doc.text(`Total des incidents: ${data.metrics.total || 0}`, 14, kpiY + 40);

  // Tableau des incidents
  doc.addPage();
  doc.setFontSize(14);
  doc.text('Liste des Incidents', 14, 20);
  
  const tableData = data.incidents.map(incident => [
    incident.ticketNumber,
    incident.title.substring(0, 30),
    incident.type === 'hardware' ? 'Matériel' : 'Applicatif',
    incident.priority === 'critical' ? 'Critique' : 
    incident.priority === 'high' ? 'Haute' : 
    incident.priority === 'medium' ? 'Moyenne' : 'Basse',
    incident.status === 'open' ? 'Ouvert' :
    incident.status === 'assigned' ? 'Assigné' :
    incident.status === 'resolved' ? 'Résolu' :
    incident.status === 'validated' ? 'Validé' :
    incident.status === 'closed' ? 'Fermé' : incident.status,
    new Date(incident.createdAt).toLocaleDateString('fr-FR'),
  ]);

  autoTable(doc, {
    head: [['Ticket', 'Titre', 'Type', 'Priorité', 'Statut', 'Date']],
    body: tableData,
    startY: 30,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [59, 130, 246] },
  });

  // Statistiques par priorité
  const priorityStats = data.incidents.reduce((acc, incident) => {
    const priority = incident.priority === 'critical' ? 'Critique' : 
                    incident.priority === 'high' ? 'Haute' : 
                    incident.priority === 'medium' ? 'Moyenne' : 'Basse';
    acc[priority] = (acc[priority] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  doc.addPage();
  doc.setFontSize(14);
  doc.text('Statistiques par Priorité', 14, 20);
  
  const priorityData = Object.entries(priorityStats).map(([priority, count]) => [
    priority,
    count.toString(),
    ((count / data.incidents.length) * 100).toFixed(1) + '%'
  ]);

  autoTable(doc, {
    head: [['Priorité', 'Nombre', 'Pourcentage']],
    body: priorityData,
    startY: 30,
    styles: { fontSize: 10 },
    headStyles: { fillColor: [59, 130, 246] },
  });

  // Statistiques par type
  const typeStats = data.incidents.reduce((acc, incident) => {
    const type = incident.type === 'hardware' ? 'Matériel' : 'Applicatif';
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  doc.addPage();
  doc.setFontSize(14);
  doc.text('Statistiques par Type', 14, 20);
  
  const typeData = Object.entries(typeStats).map(([type, count]) => [
    type,
    count.toString(),
    ((count / data.incidents.length) * 100).toFixed(1) + '%'
  ]);

  autoTable(doc, {
    head: [['Type', 'Nombre', 'Pourcentage']],
    body: typeData,
    startY: 30,
    styles: { fontSize: 10 },
    headStyles: { fillColor: [59, 130, 246] },
  });

  // Évolution du temps de résolution
  if (data.resolutionTimeEvolution && data.resolutionTimeEvolution.length > 0) {
    doc.addPage();
    doc.setFontSize(14);
    doc.text('Évolution du Temps de Résolution', 14, 20);
    
    const evolutionData = data.resolutionTimeEvolution.map(item => [
      item.ticketNumber,
      item.resolutionTimeHours.toFixed(2) + 'h',
      item.date,
    ]);

    autoTable(doc, {
      head: [['Ticket', 'Temps de résolution', 'Date']],
      body: evolutionData,
      startY: 30,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [59, 130, 246] },
    });
  }

  // Tendance des incidents (30 derniers jours)
  if (data.trendData && data.trendData.length > 0) {
    doc.addPage();
    doc.setFontSize(14);
    doc.text('Tendance des Incidents (30 derniers jours)', 14, 20);
    
    const trendData = data.trendData.map(item => [
      item.date,
      item.total.toString(),
      item.résolus.toString(),
      item.validés.toString(),
      item.fermés.toString(),
    ]);

    autoTable(doc, {
      head: [['Date', 'Total', 'Résolus', 'Validés', 'Fermés']],
      body: trendData,
      startY: 30,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [59, 130, 246] },
    });
  }

  // Liste des actifs
  if (data.assets && data.assets.length > 0) {
    doc.addPage();
    doc.setFontSize(14);
    doc.text('Liste des Actifs', 14, 20);
    
    const assetsData = data.assets.slice(0, 50).map(asset => [
      asset.assetNumber || asset.id?.toString() || '',
      (asset.name || '').substring(0, 25),
      asset.type || '',
      asset.status === 'in_service' ? 'En service' :
      asset.status === 'broken' ? 'Cassé' :
      asset.status === 'maintenance' ? 'Maintenance' :
      asset.status === 'retired' ? 'Retiré' : asset.status || '',
      (asset.location || 'Non assigné').substring(0, 20),
    ]);

    autoTable(doc, {
      head: [['Numéro', 'Nom', 'Type', 'Statut', 'Localisation']],
      body: assetsData,
      startY: 30,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [59, 130, 246] },
    });

    if (data.assets.length > 50) {
      doc.text(`(Affichage des 50 premiers actifs sur ${data.assets.length})`, 14, doc.lastAutoTable.finalY + 10);
    }
  }

  // Statistiques des actifs par type
  if (data.assets && data.assets.length > 0) {
    doc.addPage();
    doc.setFontSize(14);
    doc.text('Statistiques des Actifs par Type', 14, 20);
    
    const assetsByType = data.assets.reduce((acc, asset) => {
      const type = asset.type || 'unknown';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const typeLabels: Record<string, string> = {
      computer: "Ordinateur",
      phone: "Téléphone",
      printer: "Imprimante",
      monitor: "Moniteur",
      peripheral: "Périphérique",
      network: "Réseau",
      software: "Logiciel",
      cable: "Câble",
      consumable: "Consommable",
      rack: "Rayonnage",
      enclosure: "Enceinte",
      pdu: "PDU",
      passive: "Passif",
      unknown: "Autre",
    };

    const assetsTypeData = Object.entries(assetsByType).map(([type, count]) => [
      typeLabels[type] || type,
      count.toString(),
      ((count / data.assets.length) * 100).toFixed(1) + '%'
    ]);

    autoTable(doc, {
      head: [['Type', 'Nombre', 'Pourcentage']],
      body: assetsTypeData,
      startY: 30,
      styles: { fontSize: 10 },
      headStyles: { fillColor: [59, 130, 246] },
    });
  }

  // Statistiques des actifs par statut
  if (data.assets && data.assets.length > 0) {
    doc.addPage();
    doc.setFontSize(14);
    doc.text('Statistiques des Actifs par Statut', 14, 20);
    
    const assetsByStatus = data.assets.reduce((acc, asset) => {
      const status = asset.status || 'unknown';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const statusLabels: Record<string, string> = {
      in_service: "En service",
      broken: "Cassé",
      maintenance: "Maintenance",
      retired: "Retiré",
      unknown: "Inconnu",
    };

    const assetsStatusData = Object.entries(assetsByStatus).map(([status, count]) => [
      statusLabels[status] || status,
      count.toString(),
      ((count / data.assets.length) * 100).toFixed(1) + '%'
    ]);

    autoTable(doc, {
      head: [['Statut', 'Nombre', 'Pourcentage']],
      body: assetsStatusData,
      startY: 30,
      styles: { fontSize: 10 },
      headStyles: { fillColor: [59, 130, 246] },
    });
  }

  // Statistiques des actifs par localisation
  if (data.assets && data.assets.length > 0) {
    doc.addPage();
    doc.setFontSize(14);
    doc.text('Statistiques des Actifs par Localisation', 14, 20);
    
    const assetsByLocation = data.assets.reduce((acc, asset) => {
      const location = asset.location || 'Non assigné';
      acc[location] = (acc[location] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const assetsLocationData = Object.entries(assetsByLocation)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([location, count]) => [
        location,
        count.toString(),
        ((count / data.assets.length) * 100).toFixed(1) + '%'
      ]);

    autoTable(doc, {
      head: [['Localisation', 'Nombre', 'Pourcentage']],
      body: assetsLocationData,
      startY: 30,
      styles: { fontSize: 10 },
      headStyles: { fillColor: [59, 130, 246] },
    });
  }

  // Générer le fichier PDF
  const fileName = `Rapport_Incidents_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
}










