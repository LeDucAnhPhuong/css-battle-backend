import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { RegisterDto, LoginDto } from './dto';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwtService: JwtService,
  ) {}

  private validateStudentId(studentId: string): boolean {
    const regex = /^[a-zA-Z]{2}\d{6}$/;
    return regex.test(studentId);
  }

  async register(
    registerDto: RegisterDto,
  ): Promise<{ message: string; user: any; access_token: string }> {
    const { studentId, name } = registerDto;

    if (!this.validateStudentId(studentId)) {
      throw new BadRequestException(
        'Student ID must be in format: 2 letters + 6 digits (e.g., de180914)',
      );
    }

    const existingUser = await this.userModel.findOne({
      studentId: studentId.toLowerCase(),
    });
    if (existingUser) {
      throw new BadRequestException('Student ID already exists');
    }

    const hashedPassword = await bcrypt.hash('toiyeufpt', 10);

    const newUser = new this.userModel({
      studentId: studentId.toLowerCase(),
      name,
      password: hashedPassword,
    });

    const savedUser = await newUser.save();
    const { password: _, ...userWithoutPassword } = savedUser.toObject();

    const payload = {
      studentId: savedUser.studentId,
      sub: savedUser._id,
      name: savedUser.name,
      role: savedUser.role,
    };
    const access_token = this.jwtService.sign(payload);

    return {
      message: 'Registration successful',
      user: userWithoutPassword,
      access_token,
    };
  }

  async login(
    loginDto: LoginDto,
  ): Promise<{ message: string; user: any; access_token: string }> {
    const { studentId, password } = loginDto;

    const user = await this.userModel.findOne({
      studentId: studentId.toLowerCase(),
    });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const { password: _, ...userWithoutPassword } = user.toObject();
    const payload = {
      studentId: user.studentId,
      sub: user._id,
      name: user.name,
      role: user.role,
    };
    const access_token = this.jwtService.sign(payload);

    return {
      message: 'Login successful',
      user: userWithoutPassword,
      access_token,
    };
  }

  async findAll(): Promise<any[]> {
    const users = await this.userModel.find().select('-password');
    return users;
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id);
  }
}
