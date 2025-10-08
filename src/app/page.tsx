"use client";
import { Card, Form, Input, Button, Typography, App as AntdApp } from "antd";
import { api, setToken } from "@/lib/api";
import { useRouter } from "next/navigation";
import { LockOutlined, UserOutlined } from "@ant-design/icons";
import { useState } from "react";
import { LoginForm, LoginResponse } from "@/types";

export default function Home() {
  const router = useRouter();
  const { message } = AntdApp.useApp();
  const [loading, setLoading] = useState(false);
  const onFinish = async (values: LoginForm) => {
    try {
      setLoading(true);
      const { data } = await api.post<LoginResponse>("/auth/login", values);
      setToken(data.access_token);
      const roleRes = await api.get<{ role: string }>("/auth/me/role");
      const role = roleRes.data?.role;
      message.success("登录成功");
      if (role === "admin") router.replace("/admin");
      else router.replace("/agent");
    } catch (e: unknown) {
      const error = e as { response?: { data?: { detail?: string } } };
      message.error(error?.response?.data?.detail ?? "登录失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 16 }}>
      <Card style={{ width: 360 }}>
        <Typography.Title level={3} style={{ textAlign: "center" }}>
          12123 交管管理端入口
        </Typography.Title>
        <Form onFinish={onFinish} layout="vertical">
          <Form.Item name="username" label="用户名" rules={[{ required: true, message: "请输入用户名" }]}>
            <Input prefix={<UserOutlined />} placeholder="用户名" autoFocus />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true, message: "请输入密码" }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="密码" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={loading}>
            登录
          </Button>
        </Form>
      </Card>
    </div>
  );
}
