
BEGIN;

-- =========================================
-- 1. UTILISATEURS
-- IDs generes automatiquement par PostgreSQL
-- =========================================

INSERT INTO utilisateurs
(keycloak_id, nom_complet, email, telephone, cin, est_actif, date_creation)
VALUES
('d9353f96-351c-43e0-9c2d-e4b0b7120d42',
 'Ahmed Responsable', 'responsable@velosf.tn',
 '20111222', '11111111', TRUE, NOW()),

('449945fe-aecc-4d88-8f7f-72eb3c17145e',
 'Mohamed Technicien', 'technicien@velosf.tn',
 '22111222', '22222222', TRUE, NOW()),

('0d26795b-980d-4d9a-b094-1ce3de53c32e',
 'Ali Client', 'ali@gmail.com',
 '55111222', '33333333', TRUE, NOW());


-- =========================================
-- 2. STATIONS
-- =========================================

INSERT INTO stations
(nom, adresse, latitude, longitude, capacite, est_active, date_creation)
VALUES
('Station Centre Ville', 'Centre Ville, Sfax', 34.7406, 10.7603, 20, TRUE, NOW()),
('Station Universite', 'Route de Tunis, Sfax', 34.7520, 10.7550, 15, TRUE, NOW()),
('Station Gare', 'Gare de Sfax', 34.7380, 10.7610, 12, TRUE, NOW());


-- =========================================
-- 3. FOURNISSEURS
-- =========================================

INSERT INTO fournisseurs
(nom, email, telephone, adresse, matricule_fiscal, est_actif, date_creation)
VALUES
('Bike Tunisia', 'contact@biketunisia.tn', '74111222',
 'Sfax, Tunisie', 'MT100001', TRUE, NOW()),

('Cyclo Distribution', 'contact@cyclo.tn', '74222333',
 'Sfax, Tunisie', 'MT100002', TRUE, NOW());


-- =========================================
-- 4. TYPES DE VELOS
-- =========================================

INSERT INTO types_velo (nom, description)
VALUES
('Velo classique', 'Velo urbain classique'),
('Velo electrique', 'Velo avec assistance electrique'),
('Velo sportif', 'Velo adapte aux longues distances');


-- =========================================
-- 5. CAMIONS
-- =========================================

INSERT INTO camions
(immatriculation, capacite, est_disponible, description, date_creation)
VALUES
('123 TUN 456', 10, TRUE, 'Camion de redistribution', NOW()),
('789 TUN 123', 15, TRUE, 'Camion de maintenance', NOW());


-- =========================================
-- 6. CARTES D'ABONNEMENT
-- =========================================

INSERT INTO cartes_abonnement
(numero_carte, type_carte, statut, date_debut, date_fin, utilisateur_id, date_creation)
VALUES
(
 'CARD-AB-001',
 'ABONNEMENT',
 'ACTIVE',
 NOW() - INTERVAL '30 days',
 NOW() + INTERVAL '335 days',
 (SELECT id FROM utilisateurs WHERE keycloak_id = '0d26795b-980d-4d9a-b094-1ce3de53c32e'),
 NOW()
),
(
 'CARD-TEMP-001',
 'TEMPORAIRE',
 'ACTIVE',
 NOW(),
 NOW() + INTERVAL '1 day',
 NULL,
 NOW()
);


-- =========================================
-- 7. ITINERAIRES
-- =========================================

INSERT INTO itineraires
(nom, description, date_prevue, responsable_id, date_creation)
VALUES
(
 'Circuit Centre-Universite',
 'Redistribution des velos entre le centre et universite',
 NOW() + INTERVAL '1 day',
 (SELECT id FROM utilisateurs WHERE keycloak_id = 'd9353f96-351c-43e0-9c2d-e4b0b7120d42'),
 NOW()
),
(
 'Circuit Maintenance',
 'Collecte des velos en panne',
 NOW() + INTERVAL '2 days',
 (SELECT id FROM utilisateurs WHERE keycloak_id = 'd9353f96-351c-43e0-9c2d-e4b0b7120d42'),
 NOW()
);


-- =========================================
-- 8. VELOS
-- =========================================

INSERT INTO velos
(numero_serie, couleur, image_url, statut, date_acquisition,
 type_velo_id, fournisseur_id, station_id, date_creation)
VALUES
(
 'VELO-001', 'Rouge', NULL, 'DISPONIBLE',
 NOW() - INTERVAL '60 days',
 (SELECT id FROM types_velo WHERE nom = 'Velo classique'),
 (SELECT id FROM fournisseurs WHERE email = 'contact@biketunisia.tn'),
 (SELECT id FROM stations WHERE nom = 'Station Gare'),
 NOW()
),
(
 'VELO-002', 'Bleu', NULL, 'LOUE',
 NOW() - INTERVAL '50 days',
 (SELECT id FROM types_velo WHERE nom = 'Velo classique'),
 (SELECT id FROM fournisseurs WHERE email = 'contact@biketunisia.tn'),
 NULL,
 NOW()
),
(
 'VELO-003', 'Noir', NULL, 'EN_REPARATION',
 NOW() - INTERVAL '40 days',
 (SELECT id FROM types_velo WHERE nom = 'Velo electrique'),
 (SELECT id FROM fournisseurs WHERE email = 'contact@cyclo.tn'),
 (SELECT id FROM stations WHERE nom = 'Station Universite'),
 NOW()
),
(
 'VELO-004', 'Vert', NULL, 'DISPONIBLE',
 NOW() - INTERVAL '30 days',
 (SELECT id FROM types_velo WHERE nom = 'Velo sportif'),
 (SELECT id FROM fournisseurs WHERE email = 'contact@cyclo.tn'),
 (SELECT id FROM stations WHERE nom = 'Station Universite'),
 NOW()
),
(
 'VELO-005', 'Blanc', NULL, 'DISPONIBLE',
 NOW() - INTERVAL '20 days',
 (SELECT id FROM types_velo WHERE nom = 'Velo classique'),
 (SELECT id FROM fournisseurs WHERE email = 'contact@biketunisia.tn'),
 (SELECT id FROM stations WHERE nom = 'Station Centre Ville'),
 NOW()
);


-- =========================================
-- 9. LOCATIONS
-- =========================================

INSERT INTO locations
(date_depart, date_retour, statut, velo_id, carte_id,
 station_depart_id, station_arrivee_id)
VALUES
(
 NOW() - INTERVAL '2 days',
 NOW() - INTERVAL '1 day',
 'TERMINEE',
 (SELECT id FROM velos WHERE numero_serie = 'VELO-001'),
 (SELECT id FROM cartes_abonnement WHERE numero_carte = 'CARD-AB-001'),
 (SELECT id FROM stations WHERE nom = 'Station Centre Ville'),
 (SELECT id FROM stations WHERE nom = 'Station Gare')
),
(
 NOW() - INTERVAL '30 minutes',
 NULL,
 'EN_COURS',
 (SELECT id FROM velos WHERE numero_serie = 'VELO-002'),
 (SELECT id FROM cartes_abonnement WHERE numero_carte = 'CARD-TEMP-001'),
 (SELECT id FROM stations WHERE nom = 'Station Universite'),
 NULL
);


-- =========================================
-- 10. PAIEMENTS
-- =========================================

INSERT INTO paiements
(montant, type_paiement, statut, date_paiement, location_id)
VALUES
(
 5.000, 'FRAIS_LOCATION', 'PAYE', NOW() - INTERVAL '2 days',
 (SELECT id FROM locations
  WHERE velo_id = (SELECT id FROM velos WHERE numero_serie = 'VELO-001')
  AND statut = 'TERMINEE')
),
(
 20.000, 'CAUTION', 'PAYE', NOW() - INTERVAL '2 days',
 (SELECT id FROM locations
  WHERE velo_id = (SELECT id FROM velos WHERE numero_serie = 'VELO-001')
  AND statut = 'TERMINEE')
),
(
 3.000, 'FRAIS_LOCATION', 'PAYE', NOW() - INTERVAL '30 minutes',
 (SELECT id FROM locations
  WHERE velo_id = (SELECT id FROM velos WHERE numero_serie = 'VELO-002')
  AND statut = 'EN_COURS')
);


-- =========================================
-- 11. RECLAMATIONS
-- =========================================

INSERT INTO reclamations
(diagnostic, date_reclamation, velo_id, technicien_id)
VALUES
(
 'Probleme de freinage sur la roue avant',
 NOW() - INTERVAL '3 hours',
 (SELECT id FROM velos WHERE numero_serie = 'VELO-003'),
 (SELECT id FROM utilisateurs
  WHERE keycloak_id = '449945fe-aecc-4d88-8f7f-72eb3c17145e')
);


-- =========================================
-- 12. REPARATIONS
-- =========================================

INSERT INTO reparations
(description, cout, statut, date_debut, date_fin,
 reclamation_id, technicien_id, date_creation)
VALUES
(
 'Remplacement des patins de frein et verification du systeme',
 25.000,
 'EN_COURS',
 NOW() - INTERVAL '2 hours',
 NULL,
 (SELECT id FROM reclamations
  WHERE diagnostic = 'Probleme de freinage sur la roue avant'),
 (SELECT id FROM utilisateurs
  WHERE keycloak_id = '449945fe-aecc-4d88-8f7f-72eb3c17145e'),
 NOW()
);


-- =========================================
-- 13. MISSIONS
-- =========================================

INSERT INTO missions
(titre, description, statut, date_debut, date_fin,
 technicien_id, camion_id, itineraire_id, date_creation)
VALUES
(
 'Redistribution des velos',
 'Redistribuer les velos entre les stations',
 'EN_ATTENTE',
 NULL,
 NULL,
 (SELECT id FROM utilisateurs
  WHERE keycloak_id = '449945fe-aecc-4d88-8f7f-72eb3c17145e'),
 (SELECT id FROM camions WHERE immatriculation = '123 TUN 456'),
 (SELECT id FROM itineraires WHERE nom = 'Circuit Centre-Universite'),
 NOW()
);


-- =========================================
-- 14. ETAPES MISSION
-- =========================================

INSERT INTO etapes_mission
(ordre, type_etape, description, nombre_velos, mission_id, station_id)
VALUES
(
 1, 'COLLECTE', 'Collecter les velos disponibles', 3,
 (SELECT id FROM missions WHERE titre = 'Redistribution des velos'),
 (SELECT id FROM stations WHERE nom = 'Station Centre Ville')
),
(
 2, 'DEPOT', 'Deposer les velos a la station universite', 3,
 (SELECT id FROM missions WHERE titre = 'Redistribution des velos'),
 (SELECT id FROM stations WHERE nom = 'Station Universite')
);


-- =========================================
-- 15. TRANSFERTS VELO
-- =========================================

INSERT INTO transferts_velo
(date_transfert, velo_id, station_depart_id, station_arrivee_id, mission_id)
VALUES
(
 NOW() - INTERVAL '1 day',
 (SELECT id FROM velos WHERE numero_serie = 'VELO-004'),
 (SELECT id FROM stations WHERE nom = 'Station Centre Ville'),
 (SELECT id FROM stations WHERE nom = 'Station Universite'),
 (SELECT id FROM missions WHERE titre = 'Redistribution des velos')
);

COMMIT;


