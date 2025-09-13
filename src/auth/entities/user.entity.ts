export class User {
  id?: string;
  studentId: string;
  name: string;
  password: string;
  avatar: string;
  createdAt?: Date;
  updatedAt?: Date;

  constructor(partial: Partial<User>) {
    Object.assign(this, partial);

    if (!this.password) {
      this.password = 'toiyeufpt';
    }

    if (!this.avatar) {
      this.avatar =
        'https://cdn.tuoitre.vn/471584752817336320/2024/7/23/capybara-fpt-poly-2-17217525381221125011346.jpg';
    }
  }
}
