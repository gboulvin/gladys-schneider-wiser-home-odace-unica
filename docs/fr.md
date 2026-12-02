# Schneider Wiser Home

Pilotez vos interrupteurs, variateurs et thermostats Schneider Wiser (Odace, Unica, France) depuis Gladys, via le cloud Schneider.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes. Cherchez **Schneider Wiser Home** et cliquez sur **Installer**. Attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration**, saisissez l'e-mail et le mot de passe du compte de votre application Wiser Home, puis enregistrez. **Tester la connexion** les vérifie. L'intervalle de rafraîchissement (60 s minimum, 300 s par défaut) fixe la fréquence de lecture du cloud. L'intégration n'utilise que le cloud Schneider (pas de connexion locale) et vise la France.

## Utilisation

Ouvrez l'onglet Découverte : interrupteurs, variateurs (marche/arrêt et luminosité) et thermostats (température et consigne) apparaissent. Ajoutez-les à vos tableaux de bord et scènes. Les changements faits au mur ou dans l'appli Wiser apparaissent au rafraîchissement suivant.

## Scènes et tableaux de bord

**Déclencheurs** : _Interrupteur ou variateur modifié_ (filtre par appareil et nouvel état) et _Appareil hors ligne_. **Actions** : _Rafraîchir les appareils Wiser_ et _Régler la consigne d'un thermostat_ (5 à 30 °C). **Widget** : _Vue d'ensemble Wiser_ affiche les températures des thermostats, l'état du cloud, le nombre d'appareils et un bouton de rafraîchissement.

## Aide

Une question, un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-schneider-wiser-home-odace-unica/issues).
