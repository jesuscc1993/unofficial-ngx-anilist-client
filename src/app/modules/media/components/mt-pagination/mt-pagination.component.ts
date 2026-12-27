import { Component, EventEmitter, Input, Output } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';

import { PageInfo } from '../../../shared/types/anilist/pageInfo.types';

@Component({
  selector: 'mt-pagination',
  templateUrl: './mt-pagination.component.html',
  styleUrls: ['./mt-pagination.component.scss'],
  standalone: false,
})
export class MtPaginationComponent {
  @Input() class?: string;
  @Input() hidePageSize?: boolean;
  @Input() pageSizeOptions: number[] = [];
  @Input() pagination?: PageInfo;

  @Output() changePage: EventEmitter<PageEvent>;

  constructor() {
    this.changePage = new EventEmitter<PageEvent>();
  }

  getClass() {
    return `${this.class} ${this.isUncertain() ? 'uncertain' : ''}`;
  }

  getTotal() {
    return this.isUncertain() ? 9999 : this.pagination?.total;
  }

  private isUncertain() {
    return this.pagination?.total === 5000;
  }
}
