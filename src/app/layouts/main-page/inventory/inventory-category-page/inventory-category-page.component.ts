import {ChangeDetectionStrategy, Component, OnDestroy, OnInit} from '@angular/core';
import {ActivatedRoute, Params, Router} from "@angular/router";
import {FormControl, FormGroup, Validators} from "@angular/forms";
import {finalize, forkJoin, Subscription} from "rxjs";
import {
  InventoryCategoryInterface,
  InventoryCategoryInterfaceRequest,
  InventoryCondition,
  InventoryItemInterface,
  InventoryItemInterfaceRequest,
  InventoryItemsInterfaceRequest
} from "../../../../models/inventory/inventory.interface";
import {ApiResponseInterface} from "../../../../models/api/api-response.interface";
import {InventoryService} from "../../../../services/inventory/inventory.service";
import {MainService} from "../../../../services/main/main.service";

@Component({
  selector: 'app-inventory-category-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './inventory-category-page.component.html',
  styleUrls: ['./inventory-category-page.component.scss']
})
export class InventoryCategoryPageComponent implements OnInit, OnDestroy {
  id: number | null = null;
  category: InventoryCategoryInterface | null = null;
  items: InventoryItemInterface[] = [];
  conditionFilter: InventoryCondition | null = null;
  search: string = '';

  modal: boolean = false;
  modalPending: boolean = false;
  editId: number | null = null;
  form: FormGroup = new FormGroup({
    name: new FormControl('', Validators.required),
    number: new FormControl('', Validators.required),
    manufacturer: new FormControl(''),
    condition: new FormControl<InventoryCondition>('new'),
    note: new FormControl('')
  });

  private sub$: Subscription = new Subscription();

  constructor(private route: ActivatedRoute,
              private router: Router,
              public inventoryService: InventoryService,
              private mainService: MainService) {
  }

  ngOnInit(): void {
    this.sub$ = this.route.params.subscribe((params: Params) => {
      this.id = parseInt(params['id'], 10);
      this.mainService.setPreloaderState(true);
      this.dataLoad();
    });
  }

  dataLoad(): void {
    if (this.id === null) {
      return;
    }
    forkJoin([
      this.inventoryService.getCategory(this.id),
      this.inventoryService.getItems(this.id)
    ]).subscribe(([category, items]: [InventoryCategoryInterfaceRequest, InventoryItemsInterfaceRequest]) => {
      this.category = category.success ? category.data : null;
      this.items = items.data;
      this.mainService.setPreloaderState(false);
    });
  }

  get filtered(): InventoryItemInterface[] {
    const search: string = this.search.trim().toLowerCase();
    return this.items.filter((i: InventoryItemInterface) =>
      (this.conditionFilter === null || i.condition === this.conditionFilter) &&
      (search === '' || `${i.name} ${i.number} ${i.manufacturer}`.toLowerCase().includes(search))
    );
  }

  conditionColor(condition: InventoryCondition): string {
    return this.inventoryService.conditions.find(c => c.slug === condition)?.color ?? '';
  }

  changeCondition(item: InventoryItemInterface, condition: InventoryCondition): void {
    this.inventoryService.saveItem({condition}, item.id).subscribe((res: InventoryItemInterfaceRequest) => {
      this.mainService.showToast(res.success ? `${item.number}: стан змінено` : res.message);
      this.dataLoad();
    });
  }

  openModal(item: InventoryItemInterface | null = null): void {
    this.editId = item?.id ?? null;
    if (item !== null) {
      this.form.reset({name: item.name, number: item.number, manufacturer: item.manufacturer, condition: item.condition, note: item.note});
    } else {
      this.form.reset({name: '', number: this.nextNumber(), manufacturer: '', condition: 'new', note: ''});
    }
    this.modal = true;
  }

  submit(): void {
    if (this.form.invalid || this.id === null) {
      this.form.markAllAsTouched();
      return;
    }
    this.modalPending = true;
    this.inventoryService.saveItem({...this.form.value, category_id: this.id}, this.editId)
      .pipe(finalize(() => this.modalPending = false))
      .subscribe((res: InventoryItemInterfaceRequest) => {
        this.modal = false;
        this.mainService.showToast(res.message);
        this.dataLoad();
      });
  }

  remove(item: InventoryItemInterface): void {
    if (!confirm(`Видалити ${item.name} (${item.number})?`)) {
      return;
    }
    this.inventoryService.removeItem(item.id).subscribe((res: ApiResponseInterface) => {
      this.mainService.showToast(res.message);
      this.dataLoad();
    });
  }

  removeCategory(): void {
    if (this.id === null || this.category === null) {
      return;
    }
    if (!confirm(`Видалити категорію «${this.category.name}» разом з усіма ${this.items.length} елементами?`)) {
      return;
    }
    this.inventoryService.removeCategory(this.id).subscribe((res: ApiResponseInterface) => {
      this.mainService.showToast(res.message);
      this.router.navigate(['/', 'inventory']);
    });
  }

  private nextNumber(): string {
    const last: InventoryItemInterface | undefined = this.items[this.items.length - 1];
    if (last === undefined) {
      return '';
    }
    const match: RegExpMatchArray | null = last.number.match(/^(.*?)(\d+)$/);
    if (match === null) {
      return '';
    }
    return match[1] + String(parseInt(match[2], 10) + 1).padStart(match[2].length, '0');
  }

  ngOnDestroy(): void {
    this.sub$.unsubscribe();
  }
}
