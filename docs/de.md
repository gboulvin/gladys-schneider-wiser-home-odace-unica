# Schneider Wiser Home

Steuern Sie Ihre Schneider-Wiser-Schalter, -Dimmer und -Thermostate (Odace, Unica, Frankreich) über die Schneider-Cloud in Gladys.

## Installation

Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen. Suchen Sie **Schneider Wiser Home** und klicken Sie auf **Installieren**. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Tab **Konfiguration**, geben Sie E-Mail und Passwort Ihres Wiser-Home-Kontos ein und speichern Sie. **Verbindung testen** prüft die Angaben. Das Aktualisierungsintervall (mindestens 60 s, standardmäßig 300 s) legt fest, wie oft die Cloud gelesen wird. Die Integration nutzt nur die Schneider-Cloud (keine lokale Verbindung) und ist für Frankreich gedacht.

## Verwendung

Öffnen Sie den Tab Erkennung: Schalter, Dimmer (Ein/Aus und Helligkeit) und Thermostate (Temperatur und Sollwert) erscheinen. Fügen Sie sie Ihren Dashboards und Szenen hinzu. Änderungen am Wandtaster oder in der Wiser-App erscheinen bei der nächsten Aktualisierung.

## Szenen und Dashboards

**Auslöser**: _Schalter oder Dimmer geändert_ (Filter nach Gerät und neuem Zustand) und _Gerät offline_. **Aktionen**: _Wiser-Geräte aktualisieren_ und _Thermostat-Sollwert setzen_ (5 bis 30 °C). **Widget**: _Wiser-Übersicht_ zeigt Thermostat-Temperaturen, Cloud-Status, Geräteanzahl und eine Aktualisieren-Taste.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-schneider-wiser-home-odace-unica/issues).
