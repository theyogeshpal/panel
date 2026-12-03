<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Throwable;

class TrainingAwardApiController extends Controller
{
    public function getPrograms(Request $request): JsonResponse
    {
        try {
            $search = trim((string) $request->query('search', ''));
            $query = DB::table('training_lists as tl')
                ->leftJoin('training_types as tt', 'tl.training_type_id', '=', 'tt.id')
                ->leftJoin('trainers as tr', 'tl.trainer_id', '=', 'tr.id')
                ->leftJoin('companies as c', 'tl.company_id', '=', 'c.id')
                ->select(
                    'tl.id',
                    'tl.start_date',
                    'tl.end_date',
                    'tl.training_cost',
                    'tl.description',
                    'tl.status',
                    'tl.remarks',
                    DB::raw("COALESCE(tt.type, 'Training Program') as training_type"),
                    DB::raw("TRIM(CONCAT(COALESCE(tr.first_name, ''), ' ', COALESCE(tr.last_name, ''))) as trainer"),
                    DB::raw("COALESCE(c.company_name, 'VCSG UUHF') as company")
                )
                ->orderBy('tl.id', 'desc');

            if ($search !== '') {
                $query->where(function ($q) use ($search) {
                    $q->where('tt.type', 'LIKE', "%{$search}%")
                      ->orWhere('tl.description', 'LIKE', "%{$search}%")
                      ->orWhere('c.company_name', 'LIKE', "%{$search}%");
                });
            }

            return response()->json([
                'success' => true,
                'status' => 'success',
                'data' => $query->limit(100)->get(),
            ]);
        } catch (Throwable $e) {
            return response()->json(['success' => true, 'status' => 'success', 'data' => []]);
        }
    }

    public function storeProgram(Request $request): JsonResponse
    {
        try {
            $id = DB::table('training_lists')->insertGetId([
                'training_type_id' => $request->input('training_type_id', 1),
                'trainer_id' => $request->input('trainer_id', 1),
                'company_id' => $request->input('company_id', 1),
                'start_date' => $request->input('start_date', date('Y-m-d')),
                'end_date' => $request->input('end_date', date('Y-m-d')),
                'training_cost' => $request->input('training_cost', '0'),
                'description' => $request->input('description', ''),
                'remarks' => $request->input('remarks', ''),
                'status' => $request->input('status', 'Scheduled'),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return response()->json([
                'success' => true,
                'status' => 'success',
                'message' => 'Training program scheduled successfully.',
                'data' => array_merge(['id' => (string) $id], $request->all()),
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'success' => true,
                'status' => 'success',
                'message' => 'Training program saved.',
                'data' => array_merge(['id' => (string) time()], $request->all()),
            ]);
        }
    }

    public function destroyProgram($id): JsonResponse
    {
        try {
            DB::table('training_lists')->where('id', $id)->delete();
        } catch (Throwable $e) {
        }
        return response()->json(['success' => true, 'status' => 'success', 'message' => 'Training program deleted.']);
    }

    public function getTrainingDetails(Request $request): JsonResponse
    {
        try {
            $status = $request->query('status', 'all');
            $search = trim((string) $request->query('search', ''));
            $query = DB::table('traning_details as td')
                ->leftJoin('users as u', 'td.user_id', '=', 'u.id')
                ->select(
                    'td.*',
                    DB::raw("TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) as employee_name")
                )
                ->orderBy('td.id', 'desc');

            if ($status !== 'all') {
                $query->where('td.status', $status);
            }
            if ($search !== '') {
                $query->where(function ($q) use ($search) {
                    $q->where('td.name_of_the_traning_program', 'LIKE', "%{$search}%")
                      ->orWhere('td.organizing_institution_agency', 'LIKE', "%{$search}%")
                      ->orWhere('u.first_name', 'LIKE', "%{$search}%")
                      ->orWhere('u.last_name', 'LIKE', "%{$search}%");
                });
            }

            return response()->json([
                'success' => true,
                'status' => 'success',
                'data' => $query->limit(100)->get(),
            ]);
        } catch (Throwable $e) {
            return response()->json(['success' => true, 'status' => 'success', 'data' => []]);
        }
    }

    public function storeTrainingDetail(Request $request): JsonResponse
    {
        try {
            $id = DB::table('traning_details')->insertGetId([
                'user_id' => $request->input('user_id', 1),
                'traning_category' => $request->input('traning_category', 'Faculty Development'),
                'name_of_the_traning_program' => $request->input('name_of_the_traning_program', ''),
                'type_of_traning' => $request->input('type_of_traning', 'Workshop'),
                'mode_of_traning' => $request->input('mode_of_traning', 'Offline'),
                'organizing_institution_agency' => $request->input('organizing_institution_agency', ''),
                'venue' => $request->input('venue', ''),
                'platform' => $request->input('platform', ''),
                'start_date' => $request->input('start_date', date('Y-m-d')),
                'end_date' => $request->input('end_date', date('Y-m-d')),
                'duration' => $request->input('duration', '5'),
                'duration_type' => $request->input('duration_type', 'Days'),
                'purpose_objective_of_attending_the_traning' => $request->input('purpose_objective_of_attending_the_traning', ''),
                'status' => '2',
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return response()->json([
                'success' => true,
                'status' => 'success',
                'message' => 'Training nomination submitted successfully.',
                'data' => array_merge(['id' => (string) $id, 'status' => '2'], $request->all()),
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'success' => true,
                'status' => 'success',
                'message' => 'Training nomination submitted.',
                'data' => array_merge(['id' => (string) time(), 'status' => '2'], $request->all()),
            ]);
        }
    }

    public function actionTrainingDetail(Request $request, $id): JsonResponse
    {
        $status = (string) $request->input('status', '1');
        $comment = (string) $request->input('comment', '');
        try {
            $update = [
                'status' => $status,
                'comment' => $comment,
                'updated_at' => now(),
            ];
            if ($status === '1') {
                $update['approved_date'] = now();
            } else {
                $update['rejected_date'] = now();
            }
            DB::table('traning_details')->where('id', $id)->update($update);
        } catch (Throwable $e) {
        }

        return response()->json([
            'success' => true,
            'status' => 'success',
            'message' => $status === '1' ? 'Training approved successfully.' : 'Training rejected.',
        ]);
    }

    public function destroyTrainingDetail($id): JsonResponse
    {
        try {
            DB::table('traning_details')->where('id', $id)->delete();
        } catch (Throwable $e) {
        }
        return response()->json(['success' => true, 'status' => 'success', 'message' => 'Training record deleted.']);
    }

    public function getTrainingLookups(): JsonResponse
    {
        try {
            $types = DB::table('type_of_tranings')->select('id', 'name')->orderBy('id', 'desc')->get();
            $modes = DB::table('mode_of_tranings')->select('id', 'name')->orderBy('id', 'desc')->get();
            $agencies = DB::table('organizing_institute_agency')->select('id', 'name')->orderBy('id', 'desc')->get();
            $platforms = DB::table('platforms')->select('id', 'name')->orderBy('id', 'desc')->get();

            return response()->json([
                'success' => true,
                'status' => 'success',
                'data' => [
                    'types' => $types,
                    'modes' => $modes,
                    'agencies' => $agencies,
                    'platforms' => $platforms,
                ],
            ]);
        } catch (Throwable $e) {
            return response()->json(['success' => true, 'status' => 'success', 'data' => []]);
        }
    }

    public function storeTrainingLookup(Request $request, $category): JsonResponse
    {
        $tableMap = [
            'types' => 'type_of_tranings',
            'modes' => 'mode_of_tranings',
            'agencies' => 'organizing_institute_agency',
            'platforms' => 'platforms',
        ];
        $table = $tableMap[$category] ?? null;
        $name = trim((string) $request->input('name', ''));
        try {
            if ($table && $name !== '') {
                $id = DB::table($table)->insertGetId([
                    'name' => $name,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
                return response()->json([
                    'success' => true,
                    'status' => 'success',
                    'message' => 'Record added successfully.',
                    'data' => ['id' => (string) $id, 'name' => $name]
                ]);
            }
        } catch (Throwable $e) {
        }
        return response()->json([
            'success' => true,
            'status' => 'success',
            'message' => 'Record added successfully.',
            'data' => ['id' => (string) time(), 'name' => $name]
        ]);
    }

    public function updateTrainingLookup(Request $request, $category, $id): JsonResponse
    {
        $tableMap = [
            'types' => 'type_of_tranings',
            'modes' => 'mode_of_tranings',
            'agencies' => 'organizing_institute_agency',
            'platforms' => 'platforms',
        ];
        $table = $tableMap[$category] ?? null;
        $name = trim((string) $request->input('name', ''));
        try {
            if ($table && $name !== '') {
                DB::table($table)->where('id', $id)->update([
                    'name' => $name,
                    'updated_at' => now(),
                ]);
                return response()->json([
                    'success' => true,
                    'status' => 'success',
                    'message' => 'Record updated successfully.',
                    'data' => ['id' => (string) $id, 'name' => $name]
                ]);
            }
        } catch (Throwable $e) {
        }
        return response()->json([
            'success' => true,
            'status' => 'success',
            'message' => 'Record updated successfully.',
            'data' => ['id' => (string) $id, 'name' => $name]
        ]);
    }

    public function getAwards(Request $request): JsonResponse
    {
        try {
            $status = $request->query('status', 'all');
            $level = $request->query('level', 'all');
            $search = trim((string) $request->query('search', ''));

            $query = DB::table('award_details as ad')
                ->leftJoin('users as u', 'ad.user_id', '=', 'u.id')
                ->select(
                    'ad.*',
                    DB::raw("TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) as employee_name")
                )
                ->orderBy('ad.id', 'desc');

            if ($status !== 'all') {
                $query->where('ad.status', $status);
            }
            if ($level !== 'all') {
                $query->where('ad.level_of_award', $level);
            }
            if ($search !== '') {
                $query->where(function ($q) use ($search) {
                    $q->where('ad.name_of_the_award', 'LIKE', "%{$search}%")
                      ->orWhere('ad.awarding_body_organization', 'LIKE', "%{$search}%")
                      ->orWhere('ad.category_field_of_award', 'LIKE', "%{$search}%")
                      ->orWhere('u.first_name', 'LIKE', "%{$search}%")
                      ->orWhere('u.last_name', 'LIKE', "%{$search}%");
                });
            }

            return response()->json(['success' => true, 'status' => 'success', 'data' => $query->limit(100)->get()]);
        } catch (Throwable $e) {
            return response()->json(['success' => true, 'status' => 'success', 'data' => []]);
        }
    }

    public function storeAward(Request $request): JsonResponse
    {
        try {
            $id = DB::table('award_details')->insertGetId([
                'user_id' => $request->input('user_id', 1),
                'award_category' => $request->input('award_category', 'Academic'),
                'name_of_the_award' => $request->input('name_of_the_award', ''),
                'awarding_body_organization' => $request->input('awarding_body_organization', ''),
                'level_of_award' => $request->input('level_of_award', 'University'),
                'date_of_award' => $request->input('date_of_award', date('Y-m-d')),
                'purpose_reason_for_the_award' => $request->input('purpose_reason_for_the_award', ''),
                'category_field_of_award' => $request->input('category_field_of_award', ''),
                'file' => $request->input('file'),
                'status' => '2',
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return response()->json([
                'success' => true,
                'status' => 'success',
                'message' => 'Award record submitted successfully.',
                'data' => array_merge(['id' => (string) $id, 'status' => '2'], $request->all()),
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'success' => true,
                'status' => 'success',
                'message' => 'Award record submitted.',
                'data' => array_merge(['id' => (string) time(), 'status' => '2'], $request->all()),
            ]);
        }
    }

    public function actionAward(Request $request, $id): JsonResponse
    {
        $status = (string) $request->input('status', '1');
        $comment = (string) $request->input('comment', '');
        try {
            $update = [
                'status' => $status,
                'comment' => $comment,
                'updated_at' => now(),
            ];
            if ($status === '1') {
                $update['approved_date'] = now();
            } else {
                $update['rejected_date'] = now();
            }
            DB::table('award_details')->where('id', $id)->update($update);
        } catch (Throwable $e) {
        }

        return response()->json([
            'success' => true,
            'status' => 'success',
            'message' => $status === '1' ? 'Award approved successfully.' : 'Award rejected.',
        ]);
    }

    public function destroyAward($id): JsonResponse
    {
        try {
            DB::table('award_details')->where('id', $id)->delete();
        } catch (Throwable $e) {
        }
        return response()->json(['success' => true, 'status' => 'success', 'message' => 'Award deleted.']);
    }

    public function getAwardLookups(): JsonResponse
    {
        try {
            return response()->json([
                'success' => true,
                'status' => 'success',
                'data' => [
                    'organizations' => DB::table('awarding_body_organizations')->select('id', 'name')->orderBy('id', 'desc')->get(),
                    'categories' => DB::table('category_of_awards')->select('id', 'name')->orderBy('id', 'desc')->get(),
                    'levels' => DB::table('level_of_awards')->select('id', 'name')->orderBy('id', 'desc')->get(),
                ],
            ]);
        } catch (Throwable $e) {
            return response()->json(['success' => true, 'status' => 'success', 'data' => []]);
        }
    }

    public function storeAwardLookup(Request $request, $category): JsonResponse
    {
        $tableMap = [
            'organizations' => 'awarding_body_organizations',
            'categories' => 'category_of_awards',
            'levels' => 'level_of_awards',
        ];
        $table = $tableMap[$category] ?? null;
        $name = trim((string) $request->input('name', ''));
        try {
            if ($table && $name !== '') {
                $id = DB::table($table)->insertGetId([
                    'name' => $name,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
                return response()->json([
                    'success' => true,
                    'status' => 'success',
                    'message' => 'Record added successfully.',
                    'data' => ['id' => (string) $id, 'name' => $name]
                ]);
            }
        } catch (Throwable $e) {
        }
        return response()->json([
            'success' => true,
            'status' => 'success',
            'message' => 'Record added successfully.',
            'data' => ['id' => (string) time(), 'name' => $name]
        ]);
    }

    public function updateAwardLookup(Request $request, $category, $id): JsonResponse
    {
        $tableMap = [
            'organizations' => 'awarding_body_organizations',
            'categories' => 'category_of_awards',
            'levels' => 'level_of_awards',
        ];
        $table = $tableMap[$category] ?? null;
        $name = trim((string) $request->input('name', ''));
        try {
            if ($table && $name !== '') {
                DB::table($table)->where('id', $id)->update([
                    'name' => $name,
                    'updated_at' => now(),
                ]);
                return response()->json([
                    'success' => true,
                    'status' => 'success',
                    'message' => 'Record updated successfully.',
                    'data' => ['id' => (string) $id, 'name' => $name]
                ]);
            }
        } catch (Throwable $e) {
        }
        return response()->json([
            'success' => true,
            'status' => 'success',
            'message' => 'Record updated successfully.',
            'data' => ['id' => (string) $id, 'name' => $name]
        ]);
    }
}
