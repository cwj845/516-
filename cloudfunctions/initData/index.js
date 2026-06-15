const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    await initStudents();
    await initTasks();
    return {
      success: true,
      message: '初始化数据成功'
    };
  } catch (err) {
    console.error('初始化数据失败', err);
    return {
      success: false,
      message: '初始化数据失败',
      error: err.message
    };
  }
};

async function initStudents() {
  const students = [
    { name: '张三', className: '三年级1班', totalScore: 0 },
    { name: '李四', className: '三年级1班', totalScore: 0 },
    { name: '王五', className: '三年级2班', totalScore: 0 },
    { name: '赵六', className: '三年级2班', totalScore: 0 },
    { name: '钱七', className: '三年级1班', totalScore: 0 }
  ];

  for (const student of students) {
    const exists = await db.collection('students')
      .where({ name: student.name })
      .get();
    
    if (exists.data.length === 0) {
      await db.collection('students').add({ data: student });
      console.log(`添加学生: ${student.name}`);
    } else {
      console.log(`学生 ${student.name} 已存在`);
    }
  }
}

async function initTasks() {
  const tasks = [
    { taskName: '扫地', baseScore: 5 },
    { taskName: '擦黑板', baseScore: 3 },
    { taskName: '倒垃圾', baseScore: 4 },
    { taskName: '擦窗户', baseScore: 5 },
    { taskName: '整理图书', baseScore: 3 }
  ];

  for (const task of tasks) {
    const exists = await db.collection('tasks')
      .where({ taskName: task.taskName })
      .get();
    
    if (exists.data.length === 0) {
      await db.collection('tasks').add({ data: task });
      console.log(`添加任务: ${task.taskName}`);
    } else {
      console.log(`任务 ${task.taskName} 已存在`);
    }
  }
}
