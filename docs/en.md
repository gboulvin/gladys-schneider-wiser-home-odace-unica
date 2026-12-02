# Schneider Wiser Home

Control your Schneider Wiser switches, dimmers and thermostats (Odace, Unica, France) from Gladys, through the Schneider cloud.

## Installation

In Gladys, open **Integrations**, then the external integrations store. Search for **Schneider Wiser Home** and click **Install**. Wait for the container to start.

## Configuration

Open the **Configuration** tab and enter the email and password of your Wiser Home app account, then save. Use **Test the connection** to check them. The refresh interval (60 s minimum, 300 s by default) sets how often the cloud is read. The integration only uses the Schneider cloud (no local connection) and is meant for France.

## Usage

Open the Discovery tab: switches, dimmers (on/off and brightness) and thermostats (temperature and target) show up. Add them to your dashboards and scenes. Changes made on the wall or in the Wiser app appear at the next refresh.

## Scenes and dashboards

**Triggers**: _Switch or dimmer changed_ (filter by device and new state) and _Device offline_. **Actions**: _Refresh the Wiser devices_ and _Set a thermostat target_ (5 to 30 °C). **Widget**: _Wiser overview_ shows the thermostat temperatures, the cloud status, the device counts and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-schneider-wiser-home-odace-unica/issues).
