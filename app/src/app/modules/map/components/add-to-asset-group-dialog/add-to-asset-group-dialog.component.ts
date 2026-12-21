import { Component, Inject, ViewEncapsulation } from "@angular/core";
import {
  MatDialog,
  MatDialogRef,
  MAT_DIALOG_DATA,
} from "@angular/material/dialog";
import { AssetTypes } from "@data/asset";
import { MapSavedFiltersTypes } from "@data/map-saved-filters";
import { UntypedFormControl, Validators } from "@angular/forms";

@Component({
  selector: "map-add-to-asset-group-dialog",
  templateUrl: "./add-to-asset-group-dialog.component.html",
  styleUrls: ["./add-to-asset-group-dialog.component.scss"],
  encapsulation: ViewEncapsulation.None,
  standalone: false,
})
export class AddToAssetGroupDialogComponent {
  public createNew = false;
  public newGroupNameDecided = false;
  public newGroupName = new UntypedFormControl("", Validators.required);
  public selectedGroup: string | null;

  private readonly assetGroupFilters: Readonly<{
    [id: string]: MapSavedFiltersTypes.SavedFilter;
  }>;

  constructor(
    public dialogRef: MatDialogRef<AddToAssetGroupDialogComponent>,
    @Inject(MAT_DIALOG_DATA)
    public data: {
      selectedAssets: ReadonlyArray<AssetTypes.AssetData>;
      assetGroupFilters: ReadonlyArray<MapSavedFiltersTypes.SavedFilter>;
    },
  ) {
    this.assetGroupFilters = this.data.assetGroupFilters.reduce(
      (acc: any, assetGroupFilter) => {
        return { ...acc, [assetGroupFilter.id!]: assetGroupFilter };
      },
      {},
    );
  }

  onNoClick(): void {
    this.dialogRef.close();
  }

  deleteNewGroup() {
    this.createNew = false;
    this.newGroupNameDecided = false;
    if (this.selectedGroup === "new") {
      this.selectedGroup = null;
    }
  }

  returnUpdatedGroup() {
    if (this.selectedGroup === "new") {
      return {
        name: this.newGroupName.value,
        filter: [
          {
            inverse: false,
            valueType: AssetTypes.AssetFilterValueTypes.STRING,
            type: "GUID",
            values: this.data.selectedAssets.map((asset) => asset.asset.id),
          },
        ],
      };
    } else if (
      this.selectedGroup &&
      typeof this.assetGroupFilters[this.selectedGroup] !== "undefined"
    ) {
      return {
        ...this.assetGroupFilters[this.selectedGroup],
        filter: this.assetGroupFilters[this.selectedGroup].filter.map(
          (filter: MapSavedFiltersTypes.AssetFilterQuery) => {
            if (filter.type !== "GUID") {
              return filter;
            } else {
              return {
                ...filter,
                values: [
                  ...filter.values,
                  ...this.data.selectedAssets.map((asset) => asset.asset.id),
                ],
              };
            }
          },
        ),
      };
    }
  }
}
