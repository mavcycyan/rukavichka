import {ChangeDetectionStrategy, Component, OnInit} from '@angular/core';
import {finalize} from "rxjs";
import {FormControl, FormGroup, Validators} from "@angular/forms";
import {
  InventoryCategoriesInterfaceRequest,
  InventoryCategoryInterface,
  InventoryCategoryInterfaceRequest,
  InventoryCondition
} from "../../../../models/inventory/inventory.interface";
import {InventoryService} from "../../../../services/inventory/inventory.service";
import {MainService} from "../../../../services/main/main.service";

@Component({
  selector: 'app-inventory-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './inventory-page.component.html',
  styleUrls: ['./inventory-page.component.scss']
})
export class InventoryPageComponent implements OnInit {
  categories: InventoryCategoryInterface[] = [];
  icons: string[] = ['🥊', '🎯', '🏋️', '🪖', '✋', '🪢', '🦷', '🧤', '🩹', '⏱️', '⚖️', '🧴', '👟', '🩳', '🔔', '📦'];

  modal: boolean = false;
  modalPending: boolean = false;
  form: FormGroup = new FormGroup({
    name: new FormControl('', Validators.required),
    icon: new FormControl('🥊'),
    description: new FormControl('')
  });

  constructor(public inventoryService: InventoryService,
              private mainService: MainService) {
  }

  ngOnInit(): void {
    this.mainService.setPreloaderState(true);
    this.dataLoad();
  }

  dataLoad(): void {
    this.inventoryService.getCategories().subscribe((res: InventoryCategoriesInterfaceRequest) => {
      this.categories = res.data;
      this.mainService.setPreloaderState(false);
    });
  }

  get totals(): Record<InventoryCondition | 'all', number> {
    const totals: Record<InventoryCondition | 'all', number> = {all: 0, new: 0, good: 0, service: 0, replace: 0};
    this.categories.forEach((c: InventoryCategoryInterface) => {
      totals.all += c.total ?? 0;
      this.inventoryService.conditions.forEach(cond => totals[cond.slug] += c.conditions?.[cond.slug] ?? 0);
    });
    return totals;
  }

  share(category: InventoryCategoryInterface, condition: InventoryCondition): number {
    if (!category.total) {
      return 0;
    }
    return (category.conditions?.[condition] ?? 0) / category.total * 100;
  }

  openModal(): void {
    this.form.reset({name: '', icon: '🥊', description: ''});
    this.modal = true;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.modalPending = true;
    this.inventoryService.saveCategory(this.form.value).pipe(finalize(() => this.modalPending = false)).subscribe((res: InventoryCategoryInterfaceRequest) => {
      this.modal = false;
      this.mainService.showToast(res.message);
      this.dataLoad();
    });
  }
}
