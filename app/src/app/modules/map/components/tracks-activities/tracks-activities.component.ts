import { Component, Input, OnChanges, OnDestroy, OnInit } from "@angular/core";
import { ActivityTypes } from "@data/activity";

import Map from "ol/Map";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import Feature from "ol/Feature";
import { Stroke, Style, Fill, Text, Circle } from "ol/style.js";
import { fromLonLat } from "ol/proj";
import { Point, LineString } from "ol/geom";
import { formatUnixtime } from "@app/helpers/datetime-formatter";
import CircleStyle from "ol/style/Circle";
import ImageStyle from "ol/style/Image";

@Component({
  selector: "map-tracks-activities",
  template: "",
  standalone: false,
})
export class TracksActivitiesComponent implements OnInit, OnDestroy, OnChanges {
  @Input() activityTracks: Readonly<{
    readonly [assetId: string]: ReadonlyArray<ActivityTypes.Activity>;
  }>;
  @Input() map: Map;
  @Input() mapZoom: number;
  @Input() userTimezone: string; // Ensure the component is updated when the timezone changes.
  @Input() selectedActivity: string;
  @Input() selectActivity: (activityId: string | null) => void;

  private vectorSource: VectorSource;
  private vectorLayer: VectorLayer;
  private readonly layerTitle = "Activity Tracks Layer";

  private selectedFeature: Feature | null = null;

  ngOnInit(): void {
    this.vectorSource = new VectorSource();
    this.vectorLayer = new VectorLayer({
      source: this.vectorSource,
      zIndex: 22,
      renderBuffer: 200,
    });
    this.map.addLayer(this.vectorLayer);
    const features = this.createActivityFeatures();
    this.vectorSource.addFeatures(features);
    const lineStrings = this.createActivityLineStrings();
    this.vectorSource.addFeatures(lineStrings);

    this.map.once("postrender", () => {
      this.map.on("pointermove", (event) => {
        const pixel = this.map.getEventPixel(event.originalEvent);
        this.vectorLayer.getFeatures(pixel).then((features) => {
          const feature = features.length ? features[0] : null;
          if (feature !== null && typeof feature.getId() !== "undefined") {
            this.selectActivity(feature.getId()?.toString() ?? "");
          } else if (this.selectedFeature !== null) {
            this.selectActivity(null);
          }
        });
      });
    });

    this.vectorLayer.getSource()?.changed();
  }

  ngOnChanges() {
    if (typeof this.vectorSource !== "undefined") {
      this.vectorSource.clear();
      const features = this.createActivityFeatures();
      this.vectorSource.addFeatures(features);
      const lineStrings = this.createActivityLineStrings();
      this.vectorSource.addFeatures(lineStrings);
      this.vectorLayer.getSource()?.changed();

      if (this.selectedFeature !== null) {
        const style = this.selectedFeature.getStyle();
        if (style instanceof Style) {
          const image = style.getImage();
          if (image instanceof CircleStyle) {
            image?.setRadius(3);
            image.setOpacity(1);
          }
        }
      }
      if (this.selectedActivity !== null) {
        this.selectedFeature = this.vectorSource.getFeatureById(
          this.selectedActivity,
        );

        const style = this.selectedFeature?.getStyle();
        if (style instanceof Style) {
          const image = style.getImage();
          if (image instanceof CircleStyle) {
            image.setRadius(8);
            image.setOpacity(0.6);
          }
        }
      } else {
        this.selectedFeature = null;
      }
    }
  }

  ngOnDestroy() {
    this.map.removeLayer(this.vectorLayer);
  }

  createActivityFeatures() {
    return Object.values(this.activityTracks).reduce(
      (features: Array<Feature>, activities) => {
        features = features.concat(
          activities.reduce((activityFeatures: any, activity) => {
            if (
              typeof activity.longitude !== "undefined" &&
              typeof activity.latitude !== "undefined"
            ) {
              activityFeatures.push(
                this.createNewActivityFeature(
                  activity.faReportID,
                  activity.longitude,
                  activity.latitude,
                  activity.activityType,
                  activity.startDate,
                ),
              );
            }
            activityFeatures = activityFeatures.concat(
              activity.relatedActivities.reduce(
                (relatedFeatures: any, relatedActivity) => {
                  relatedFeatures.push(
                    this.createNewActivityFeature(
                      activity.faReportID,
                      relatedActivity.longitude,
                      relatedActivity.latitude,
                      relatedActivity.activityType,
                      relatedActivity.occurence,
                    ),
                  );
                  return relatedFeatures;
                },
                [],
              ),
            );
            return activityFeatures;
          }, []),
        );
        return features;
      },
      [],
    );
  }

  createActivityLineStrings() {
    return Object.values(this.activityTracks).reduce(
      (lineStrings: Array<Feature>, activities) => {
        const sortedActivities = [...activities].sort((a1, a2) => {
          return a1.startDate - a2.startDate;
        });
        const coordinates = sortedActivities.reduce(
          (coordinates: any, activity) => {
            if (
              typeof activity.longitude !== "undefined" &&
              typeof activity.latitude !== "undefined"
            ) {
              coordinates.push(
                fromLonLat([activity.longitude, activity.latitude]),
              );
            }
            coordinates = coordinates.concat(
              [...activity.relatedActivities]
                .sort((a1, a2) => {
                  return a1.occurence - a2.occurence;
                })
                .reduce((relatedCoordinates: any, relatedActivity) => {
                  relatedCoordinates.push(
                    fromLonLat([
                      relatedActivity.longitude,
                      relatedActivity.latitude,
                    ]),
                  );
                  return relatedCoordinates;
                }, []),
            );
            return coordinates;
          },
          [],
        );
        const segmentFeature = new Feature(new LineString(coordinates));
        segmentFeature.setStyle(
          new Style({
            fill: new Fill({ color: "green" }),
            stroke: new Stroke({ color: "green", width: 2 }),
          }),
        );
        lineStrings.push(segmentFeature);
        return lineStrings;
      },
      [],
    );
  }

  createNewActivityFeature(
    id: number,
    longitude: number,
    latitude: number,
    text: string,
    timestamp: number,
  ) {
    const feature = new Feature(new Point(fromLonLat([longitude, latitude])));
    feature.setStyle(
      new Style({
        image: new Circle({
          radius: 3.5,
          fill: new Fill({ color: "green" }),
        }),
      }),
    );

    feature.setId(id + "-" + text);

    if (feature.getId() === this.selectedActivity) {
      const style = feature.getStyle();
      if (style instanceof Style) {
        style.setText(
          new Text({
            font: "13px Calibri,sans-serif",
            fill: new Fill({ color: "#000000" }),
            padding: [5, 5, 5, 5],
            offsetX: 10,
            textAlign: "left",
            text:
              text
                .toLowerCase()
                .replace(/^_*(.)|_+(.)/g, (s, c, d) =>
                  c ? c.toUpperCase() : " " + d.toUpperCase(),
                ) +
              " " +
              formatUnixtime(timestamp),
          }),
        );
      }
    }

    return feature;
  }
}
