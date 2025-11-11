import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { RepairService, RepairFormData } from '../../../services/repair.service';


// Interfaces
interface FormOption {
  value: string;
  text: string;
}

@Component({
  selector: 'app-repair-form',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './repair-form.component.html',
  styleUrls: ['./repair-form.component.css']
})
export class RepairFormComponent implements OnInit {

  repairForm!: FormGroup;
  isSubmitting = false;
  submitSuccess = false;
  submitError = '';
  selectedFiles: File[] = [];
  imagePreviewUrls: string[] = [];
  generatedTicketNumber = '';

  // Form options data
  positions: FormOption[] = [
    { value: 'teacher', text: 'ข้าราชการครู' },
    { value: 'staff', text: 'เจ้าหน้าที่สำนักงาน' },
    { value: 'other', text: 'อื่นๆ' }
  ];

  departments: FormOption[] = [
    { value: 'thai', text: 'กลุ่มสาระฯ ภาษาไทย' },
    { value: 'foreign-lang', text: 'กลุ่มสาระฯ ภาษาต่างประเทศ' },
    { value: 'social', text: 'กลุ่มสาระฯ สังคมศึกษา ศาสนา และวัฒนธรรม' },
    { value: 'science', text: 'กลุ่มสาระฯ วิทยาศาสตร์และเทคโนโลยี' },
    { value: 'math', text: 'กลุ่มสาระฯ คณิตศาสตร์' },
    { value: 'art', text: 'กลุ่มสาระฯ ศิลปะ' },
    { value: 'health', text: 'กลุ่มสาระฯ สุขศึกษาและพลศึกษา' },
    { value: 'career', text: 'กลุ่มสาระฯ การงานอาชีพ' },
    { value: 'student-dev', text: 'กิจกรรมพัฒนาผู้เรียน' },
    { value: 'admin-general', text: 'กลุ่มบริหารทั่วไป' },
    { value: 'admin-hr', text: 'กลุ่มบริหารงานบุคคล' },
    { value: 'admin-academic', text: 'กลุ่มบริหารวิชาการ' },
    { value: 'admin-budget', text: 'กลุ่มบริหารงบประมาณ' },
    { value: 'admin-director', text: 'กลุ่มสำนักงานผู้อำนวยการ' }
  ];

  repairCategories: FormOption[] = [
    { value: 'electrical', text: 'ประเภทไฟฟ้า' },
    { value: 'plumbing', text: 'ประเภทประปา / สุขาภิบาล' },
    { value: 'construction', text: 'ไม้ / ปูน / เหล็ก / ประตู' },
    { value: 'audiovisual', text: 'งานโสตทัศนูปกรณ์' }
  ];

  repairSubCategories: { [key: string]: FormOption[] } = {
    electrical: [
      { value: 'light-bulb', text: 'หลอดไฟ' },
      { value: 'fan', text: 'พัดลม' },
      { value: 'air-conditioner', text: 'เครื่องปรับอากาศ' },
      { value: 'telephone', text: 'โทรศัพท์' },
      { value: 'water-cooler', text: 'เครื่องทำน้ำเย็น' },
      { value: 'television', text: 'โทรทัศน์' },
      { value: 'other', text: 'อื่นๆ' }
    ],
    plumbing: [
      { value: 'water-pipe', text: 'ท่อประปา' },
      { value: 'faucet', text: 'ก๊อกน้ำ' },
      { value: 'shower-head', text: 'หัวฉีดชำละ' },
      { value: 'toilet-system', text: 'ระบบชักโครก' },
      { value: 'drainage', text: 'ระบบน้ำทิ้ง' },
      { value: 'sewage', text: 'ระบบสิ่งปฏิกูล' },
      { value: 'other', text: 'อื่นๆ' }
    ],
    construction: [
      { value: 'table', text: 'โต๊ะ' },
      { value: 'chair', text: 'เก้าอี้' },
      { value: 'cabinet', text: 'ตู้' },
      { value: 'door', text: 'ประตู' },
      { value: 'window', text: 'หน้าต่าง' },
      { value: 'door-handle', text: 'ลูกบิดประตู / กลอนประตู' },
      { value: 'floor-wall-ceiling', text: 'พื้น / ผนัง / ฝ้า' },
      { value: 'other', text: 'อื่นๆ' }
    ],
    audiovisual: [
      { value: 'microphone', text: 'ไมค์' },
      { value: 'speaker', text: 'ลำโพง' },
      { value: 'amplifier', text: 'เครื่องขยายเสียง' },
      { value: 'other', text: 'อื่นๆ' }
    ]
  };

  // File upload settings
  maxFileSize = 5 * 1024 * 1024; // 5MB
  allowedFileTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  maxFiles = 5;

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private repairService: RepairService,

  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.setupFormListeners();
    this.loadUserDataFromAuth();
    this.checkQueryParams();
  }

  /**
   * Check for query parameters (pre-selected category)
   */
  private checkQueryParams(): void {
    const urlParams = new URLSearchParams(window.location.search);
    const categoryParam = urlParams.get('category');
    if (categoryParam && this.repairCategories.some(cat => cat.value === categoryParam)) {
      this.repairForm.patchValue({ repairCategory: categoryParam });
    }
  }

  /**
   * Initialize reactive form with validation
   */
  private initializeForm(): void {
    this.repairForm = this.formBuilder.group({
      // ข้อมูลผู้แจ้ง
      reporterName: ['', [Validators.required, Validators.minLength(3)]],
      reporterPhone: ['', [Validators.required, Validators.pattern(/^[0-9]{9,10}$/)]],
      position: ['', Validators.required],
      otherPosition: [''],
      department: ['', Validators.required],
      
      // หมวดหมู่งานซ่อม
      repairCategory: ['', Validators.required],
      repairSubCategory: ['', Validators.required],
      otherSubCategory: [''],
      
      // รายละเอียดเพิ่มเติม
      location: ['', Validators.required],
      assetCode: [''],
      description: ['', [Validators.required, Validators.minLength(10)]]
    });
  }

  /**
   * Setup form listeners for conditional validation
   */
  private setupFormListeners(): void {
    // Listen to position changes
    this.repairForm.get('position')?.valueChanges.subscribe(value => {
      const otherPositionControl = this.repairForm.get('otherPosition');
      if (value === 'other') {
        otherPositionControl?.setValidators([Validators.required, Validators.minLength(2)]);
      } else {
        otherPositionControl?.clearValidators();
        otherPositionControl?.setValue('');
      }
      otherPositionControl?.updateValueAndValidity();
    });

    // Listen to repair category changes
    this.repairForm.get('repairCategory')?.valueChanges.subscribe(value => {
      this.repairForm.get('repairSubCategory')?.setValue('');
      this.repairForm.get('otherSubCategory')?.setValue('');
      const otherSubCategoryControl = this.repairForm.get('otherSubCategory');
      otherSubCategoryControl?.clearValidators();
      otherSubCategoryControl?.updateValueAndValidity();
    });

    // Listen to repair sub-category changes
    this.repairForm.get('repairSubCategory')?.valueChanges.subscribe(value => {
      const otherSubCategoryControl = this.repairForm.get('otherSubCategory');
      if (value === 'other') {
        otherSubCategoryControl?.setValidators([Validators.required, Validators.minLength(3)]);
      } else {
        otherSubCategoryControl?.clearValidators();
        otherSubCategoryControl?.setValue('');
      }
      otherSubCategoryControl?.updateValueAndValidity();
    });
  }

  /**
   * Load user data from authentication service
   */
  private loadUserDataFromAuth(): void {
  const currentUser = this.repairService.getCurrentUser();
  if (currentUser) {
    this.repairForm.patchValue({
      reporterName: currentUser.name,
      reporterPhone: currentUser.phone || '',
      department: currentUser.department || ''
    });
  }
}

  /**
   * Get subcategories for selected repair category
   */
  getCurrentSubCategories(): FormOption[] {
    const categoryValue = this.repairForm.get('repairCategory')?.value;
    return categoryValue ? this.repairSubCategories[categoryValue] || [] : [];
  }

  /**
   * Check if position "other" is selected
   */
  get showOtherPosition(): boolean {
    return this.repairForm.get('position')?.value === 'other';
  }

  /**
   * Check if sub-category "other" is selected
   */
  get showOtherSubCategory(): boolean {
    return this.repairForm.get('repairSubCategory')?.value === 'other';
  }

  /**
   * Handle file selection
   */
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.handleFiles(Array.from(input.files));
    }
  }

  /**
   * Handle file drop
   */
  onFileDrop(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer?.files) {
      this.handleFiles(Array.from(event.dataTransfer.files));
    }
  }

  /**
   * Process selected files
   */
  private handleFiles(files: File[]): void {
    // Check total file count
    if (this.selectedFiles.length + files.length > this.maxFiles) {
      alert(`สามารถอัพโหลดได้สูงสุด ${this.maxFiles} ไฟล์`);
      return;
    }

    files.forEach(file => {
      if (this.validateFile(file)) {
        this.selectedFiles.push(file);
        this.createImagePreview(file);
      }
    });
  }

  /**
   * Validate individual file
   */
  private validateFile(file: File): boolean {
    // Check file type
    if (!this.allowedFileTypes.includes(file.type)) {
      alert(`ไฟล์ ${file.name} ไม่ใช่รูปภาพที่รองรับ\nรองรับ: JPG, PNG, GIF, WebP`);
      return false;
    }

    // Check file size
    if (file.size > this.maxFileSize) {
      alert(`ไฟล์ ${file.name} มีขนาดใหญ่เกินไป\nขนาดสูงสุด: ${this.getFileSize(this.maxFileSize)}`);
      return false;
    }

    return true;
  }

  /**
   * Create image preview
   */
  private createImagePreview(file: File): void {
    const reader = new FileReader();
    reader.onload = (e) => {
      this.imagePreviewUrls.push(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  }

  /**
   * Remove selected file
   */
  removeImage(index: number): void {
    this.selectedFiles.splice(index, 1);
    this.imagePreviewUrls.splice(index, 1);
  }

  /**
   * Format file size for display
   */
  getFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Auto-format phone number input
   */
  onPhoneInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value.replace(/\D/g, ''); // Remove non-digits
    
    // Format phone number with dashes
    if (value.length > 3 && value.length <= 6) {
      value = value.slice(0, 3) + '-' + value.slice(3);
    } else if (value.length > 6) {
      value = value.slice(0, 3) + '-' + value.slice(3, 6) + '-' + value.slice(6, 10);
    }
    
    input.value = value;
    this.repairForm.get('reporterPhone')?.setValue(value.replace(/-/g, ''), { emitEvent: false });
  }

  /**
   * Check if form field has error
   */
  hasError(fieldName: string): boolean {
    const field = this.repairForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  /**
   * Get error message for field
   */
  getErrorMessage(fieldName: string): string {
    const field = this.repairForm.get(fieldName);
    if (!field || !field.errors) return '';

    const errors = field.errors;
    
    if (errors['required']) return 'กรุณากรอกข้อมูลในช่องนี้';
    if (errors['minlength']) {
      return `กรุณากรอกอย่างน้อย ${errors['minlength'].requiredLength} ตัวอักษร`;
    }
    if (errors['pattern']) return 'รูปแบบเบอร์โทรศัพท์ไม่ถูกต้อง (9-10 หลัก)';

    return 'ข้อมูลไม่ถูกต้อง';
  }

  /**
   * Submit form
   */
  onSubmit(): void {
    if (this.repairForm.invalid) {
      // Mark all fields as touched to show validation errors
      this.markFormGroupTouched();
      this.submitError = 'กรุณาตรวจสอบข้อมูลที่กรอกให้ครบถ้วนและถูกต้อง';
      return;
    }

    this.isSubmitting = true;
    this.submitError = '';

    // Prepare form data
    const formData: RepairFormData = {
      ...this.repairForm.value,
      images: this.selectedFiles
    };

    // Submit to service
    this.repairService.createRepairRequest(formData).subscribe({
      next: (result: any) => {
        this.submitSuccess = true;
        this.generatedTicketNumber = result.ticketNumber;
        this.isSubmitting = false;
        
        // Auto-redirect after success
        setTimeout(() => {
          this.router.navigate(['/repair-status'], { 
            queryParams: { ticket: result.ticketNumber } 
          });
        }, 3000);
      },
      error: (error: any) => {
        this.submitError = error.message || 'เกิดข้อผิดพลาดในการส่งข้อมูล กรุณาลองใหม่อีกครั้ง';
        this.isSubmitting = false;
        console.error('Error creating repair request:', error);
      }
    });
  }

  /**
   * Mark all form fields as touched
   */
  private markFormGroupTouched(): void {
    Object.keys(this.repairForm.controls).forEach(key => {
      const control = this.repairForm.get(key);
      control?.markAsTouched();
    });
  }

  /**
   * Reset form to initial state
   */
  resetForm(): void {
    this.repairForm.reset();
    this.selectedFiles = [];
    this.imagePreviewUrls = [];
    this.submitSuccess = false;
    this.submitError = '';
    this.generatedTicketNumber = '';
    
    // Reload user data
    this.loadUserDataFromAuth();
  }

  /**
   * Go back to previous page
   */
  goBack(): void {
    if (this.repairForm.dirty && !this.submitSuccess) {
      if (confirm('คุณมีการเปลี่ยนแปลงข้อมูลที่ยังไม่ได้บันทึก\nต้องการออกจากหน้านี้หรือไม่?')) {
        this.router.navigate(['/']);
      }
    } else {
      this.router.navigate(['/']);
    }
  }

  /**
   * Cancel and go back
   */
  onCancel(): void {
    this.goBack();
  }

  /**
   * View ticket status
   */
  viewTicketStatus(): void {
    if (this.generatedTicketNumber) {
      this.router.navigate(['/repair-status'], { 
        queryParams: { ticket: this.generatedTicketNumber } 
      });
    }
  }

  /**
   * Create another request
   */
  createAnother(): void {
    this.resetForm();
  }

  /**
   * TrackBy functions for ngFor performance
   */
  trackByValue(index: number, item: FormOption): string {
    return item.value;
  }

  trackByIndex(index: number): number {
    return index;
  }
}