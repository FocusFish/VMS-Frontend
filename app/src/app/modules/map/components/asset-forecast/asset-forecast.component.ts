import { Component, Input, OnInit, OnDestroy, OnChanges } from "@angular/core";
import { Store } from "@ngrx/store";
import {
  AssetReducer,
  AssetActions,
  AssetSelectors,
  AssetTypes,
} from "@data/asset";
import { intToRGB, hashCode, destinationPoint } from "@app/helpers/helpers";

import Map from "ol/Map";
import { Style, Icon } from "ol/style.js";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import { fromLonLat } from "ol/proj";

@Component({
  selector: "map-asset-forecast",
  template: "",
  standalone: false,
})
export class AssetForecastComponent implements OnInit, OnDestroy, OnChanges {
  @Input() assetMovements: Array<AssetTypes.AssetMovement>;
  @Input() map: Map;
  @Input() forecastInterval: number;

  private vectorSource: VectorSource;
  private vectorLayer: VectorLayer;
  private readonly layerTitle = "Asset Destinations Layer";
  private renderedAssetIds: Array<string> = [];

  ngOnInit() {
    this.vectorSource = new VectorSource();
    this.vectorLayer = new VectorLayer({
      source: this.vectorSource,
      zIndex: 20,
      renderBuffer: 200,
    });
    this.map.addLayer(this.vectorLayer);
    Object.keys(this.assetMovements).map((assetId: string) => {
      this.renderedAssetIds.push(assetId);
      this.drawFuturePosition(this.assetMovements[parseInt(assetId, 10)]);
    });
    this.vectorLayer.getSource()?.changed();
  }

  ngOnChanges() {
    // ngOnChange runs before ngOnInit when component mounts, we don't want to run this code then, only on updates.
    if (typeof this.vectorSource !== "undefined") {
      const newRenderedAssetIds: string[] = [];
      this.renderedAssetIds.map((assetId) => {
        if (
          !Object.keys(this.assetMovements).find(
            (currentAssetId) => currentAssetId === assetId,
          )
        ) {
          this.removeForecast(assetId);
        } else {
          newRenderedAssetIds.push(assetId);
        }
      });
      Object.keys(this.assetMovements).map((assetId) => {
        if (newRenderedAssetIds.indexOf(assetId) === -1) {
          newRenderedAssetIds.push(assetId);
        }
        this.drawFuturePosition(this.assetMovements[parseInt(assetId, 10)]);
      });
      this.vectorLayer.getSource()?.changed();
      this.renderedAssetIds = newRenderedAssetIds;
    }
  }

  ngOnDestroy() {
    this.map.removeLayer(this.vectorLayer);
  }

  removeForecast(assetId: string) {
    this.vectorSource.getFeatures().map((feature) => {
      if (feature.getId()?.toString()?.includes(assetId)) {
        this.vectorSource.removeFeature(feature);
      }
    });
  }

  drawFuturePosition(asset: AssetTypes.AssetMovement) {
    const speed = (asset?.movement?.speed ?? 0) * 1852; // nautical miles/h to km/h
    const futureFeatures: Array<Feature> = [];
    const forecastInterval =
      this.forecastInterval === null ? 30 : this.forecastInterval;
    for (let i = 0; i < 2; i++) {
      const minutes = forecastInterval * (i + 1);
      const futurePosition = destinationPoint(
        asset.movement.location.latitude,
        asset.movement.location.longitude,
        speed,
        minutes,
        asset.movement.heading,
      );
      const position = new Point(
        fromLonLat([futurePosition[1], futurePosition[0]]),
      );
      const id = "futurePos_" + i + "_" + asset.asset;
      const cachedFeature = this.vectorSource.getFeatureById(id);

      if (cachedFeature == null) {
        const futureFeature = new Feature(position);
        futureFeature.setStyle(
          new Style({
            image: new Icon({
              src: "/assets/angle_up.png",
              scale: 0.8,
              color: "#" + intToRGB(hashCode(asset.asset)),
            }),
          }),
        );
        futureFeature.setId(id);
        this.vectorSource.addFeature(futureFeature);
        futureFeatures[i] = futureFeature;
      } else {
        cachedFeature.setGeometry(position);
        futureFeatures[i] = cachedFeature;
      }
    }

    let dx = 0;
    let dy = 0;

    const point1 = futureFeatures[1] as Feature<Point>;
    const point2 = futureFeatures[0] as Feature<Point>;

    const coords1 = point1?.getGeometry()?.getCoordinates()[1];
    const coords2 = point2?.getGeometry()?.getCoordinates()[1];

    const coords3 = point1?.getGeometry()?.getCoordinates()[0];
    const coords4 = point2?.getGeometry()?.getCoordinates()[0];

    if (coords1 && coords2) {
      dx = coords1 - coords2;
    }

    if (coords3 && coords4) {
      dy = coords3 - coords4;
    }

    if (dy && dx) {
      const rot = Math.atan2(dy, dx);

      const style1 = point1.getStyle();

      if (style1 instanceof Style) {
        style1.getImage()?.setRotation(rot);
      }

      const style2 = point2.getStyle();

      if (style2 instanceof Style) {
        style2.getImage()?.setRotation(rot);
      }
    }
  }
}
